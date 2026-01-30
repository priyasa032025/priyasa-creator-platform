const express = require('express');
const router = express.Router();
const creatorController = require('../controllers/creatorController');
const AffiliateService = require('../services/affiliateService');
const OrderWishlistService = require('../services/orderWishlistService');
const { authenticateCreator } = require('../middlewares/authMiddleware');
const creatorApproved = require('../middlewares/creatorApproved');

// Step 1: Creator Registration (Public - Apply)
router.post('/register', creatorController.register);

// Step 2: Creator Login/Verification (Public)
router.post('/login', creatorController.login);
router.post('/verify-otp', creatorController.verifyOTP);
router.post('/resend-otp', creatorController.resendOTP);

// Step 3: Submit Application (Protected - After registration)
router.post('/apply', authenticateCreator, creatorController.submitApplication);

// Step 3.5: Check Status (Protected - Anyone can check)
router.get('/status', authenticateCreator, creatorController.getStatus);

// Step 4: Dashboard & Features (Protected + Approved required)
router.patch('/profile', authenticateCreator, creatorApproved, creatorController.updateProfile);
router.post('/withdrawal-request', authenticateCreator, creatorApproved, creatorController.requestWithdrawal);
router.get('/withdrawals', authenticateCreator, creatorApproved, creatorController.getWithdrawals);

/**
 * @route GET /api/creator/referral-stats
 * @desc Get referral statistics for creator dashboard
 * @access Private (Creator)
 */
router.get('/referral-stats', authenticateCreator, async (req, res) => {
  try {
    const creatorId = req.creator.id;

    const affiliateStats = await AffiliateService.getAnalytics(creatorId);

    res.json({
      success: true,
      data: {
        totalLinks: affiliateStats.data?.totalLinks || 0,
        totalClicks: affiliateStats.data?.totalClicks || 0,
        totalOrders: affiliateStats.data?.totalOrders || 0,
        totalCommission: affiliateStats.data?.totalCommission || 0,
        pendingCommission: affiliateStats.data?.pendingCommission || 0,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * ==========================================
 * ORDERS - Get customer orders from WooCommerce
 * ==========================================
 */

/**
 * @route GET /api/creator/orders
 * @desc Get all orders for authenticated creator
 * @access Private (Creator - Approved)
 */
router.get('/orders', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const { status, limit = 20, offset = 0 } = req.query;
    const creatorEmail = req.creator.email;

    const result = await OrderWishlistService.getCustomerOrders(creatorEmail, {
      status,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route GET /api/creator/orders/statistics
 * @desc Get order statistics for creator dashboard
 * @access Private (Creator - Approved)
 */
router.get('/orders/statistics', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const creatorEmail = req.creator.email;
    const result = await OrderWishlistService.getOrderStatistics(creatorEmail);
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * ==========================================
 * WISHLISTS - Create and manage wishlists
 * ==========================================
 */

/**
 * @route GET /api/creator/wishlists
 * @desc Get all wishlists for creator
 * @access Private (Creator - Approved)
 */
router.get('/wishlists', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const creatorId = req.creator.id;
    const result = await OrderWishlistService.getCreatorWishlists(creatorId);
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route POST /api/creator/wishlists
 * @desc Create new wishlist
 * @access Private (Creator - Approved)
 */
router.post('/wishlists', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const { name, description } = req.body;
    const creatorId = req.creator.id;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Wishlist name is required',
      });
    }

    const result = await OrderWishlistService.createWishlist(
      creatorId,
      name,
      description
    );

    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route GET /api/creator/wishlists/:wishlistId
 * @desc Get wishlist details with items
 * @access Private (Creator - Approved)
 */
router.get('/wishlists/:wishlistId', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const { wishlistId } = req.params;
    const creatorId = req.creator.id;

    const result = await OrderWishlistService.getWishlistDetails(creatorId, wishlistId);
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route POST /api/creator/wishlists/:wishlistId/products
 * @desc Add product to wishlist
 * @access Private (Creator - Approved)
 */
router.post(
  '/wishlists/:wishlistId/products',
  authenticateCreator,
  creatorApproved,
  async (req, res) => {
    try {
      const { wishlistId } = req.params;
      const creatorId = req.creator.id;
      const { productId, productName, productImage, productPrice, productUrl } = req.body;

      if (!productId || !productName || !productUrl) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields: productId, productName, productUrl',
        });
      }

      const result = await OrderWishlistService.addToWishlist(
        creatorId,
        wishlistId,
        {
          productId,
          productName,
          productImage,
          productPrice,
          productUrl,
        }
      );

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
);

/**
 * @route DELETE /api/creator/wishlists/:wishlistId/products/:productId
 * @desc Remove product from wishlist
 * @access Private (Creator - Approved)
 */
router.delete(
  '/wishlists/:wishlistId/products/:productId',
  authenticateCreator,
  creatorApproved,
  async (req, res) => {
    try {
      const { wishlistId, productId } = req.params;
      const creatorId = req.creator.id;

      const result = await OrderWishlistService.removeFromWishlist(
        creatorId,
        wishlistId,
        productId
      );

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
);

/**
 * ==========================================
 * REFERRAL LINKS - Generate shareable links
 * ==========================================
 */

/**
 * @route GET /api/creator/referral-links
 * @desc Get all referral links for creator with optional filters
 * @access Private (Creator - Approved)
 */
router.get(
  '/referral-links',
  authenticateCreator,
  creatorApproved,
  async (req, res) => {
    try {
      const creatorId = req.creator.id;
      const { source, sortBy = 'revenue' } = req.query;

      const filters = {};
      if (source && source !== 'all') {
        filters.source = source;
      }

      const result = await AffiliateService.getCreatorAffiliateLinks(creatorId, filters);

      // Sort links
      if (result.success && result.data) {
        const sorted = [...result.data].sort((a, b) => {
          switch (sortBy) {
            case 'revenue':
              return (b.revenue || 0) - (a.revenue || 0);
            case 'clicks':
              return (b.clicks || 0) - (a.clicks || 0);
            case 'conversions':
              return (b.conversions || 0) - (a.conversions || 0);
            case 'date':
              return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            default:
              return 0;
          }
        });
        result.data = sorted;
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
);

/**
 * @route GET /api/creator/referral-links/:id
 * @desc Get specific referral link details
 * @access Private (Creator - Approved)
 */
router.get(
  '/referral-links/:id',
  authenticateCreator,
  creatorApproved,
  async (req, res) => {
    try {
      const { id } = req.params;
      const creatorId = req.creator.id;

      const AffiliateLink = require('../models/AffiliateLink');
      const link = await AffiliateLink.findOne({
        where: { id, creatorId },
      });

      if (!link) {
        return res.status(404).json({
          success: false,
          error: 'Link not found',
        });
      }

      res.json({
        success: true,
        data: link,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
);

/**
 * @route PATCH /api/creator/referral-links/:id
 * @desc Update referral link (name, status)
 * @access Private (Creator - Approved)
 */
router.patch(
  '/referral-links/:id',
  authenticateCreator,
  creatorApproved,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { customName, status } = req.body;
      const creatorId = req.creator.id;

      const AffiliateLink = require('../models/AffiliateLink');
      const link = await AffiliateLink.findOne({
        where: { id, creatorId },
      });

      if (!link) {
        return res.status(404).json({
          success: false,
          error: 'Link not found',
        });
      }

      // Update fields
      if (customName !== undefined) {
        link.customName = customName;
      }
      if (status !== undefined) {
        link.status = status;
      }

      await link.save();

      res.json({
        success: true,
        data: link,
        message: 'Link updated successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
);

/**
 * @route DELETE /api/creator/referral-links/:id
 * @desc Delete referral link
 * @access Private (Creator - Approved)
 */
router.delete(
  '/referral-links/:id',
  authenticateCreator,
  creatorApproved,
  async (req, res) => {
    try {
      const { id } = req.params;
      const creatorId = req.creator.id;

      const AffiliateLink = require('../models/AffiliateLink');
      const link = await AffiliateLink.findOne({
        where: { id, creatorId },
      });

      if (!link) {
        return res.status(404).json({
          success: false,
          error: 'Link not found',
        });
      }

      await link.destroy();

      res.json({
        success: true,
        message: 'Link deleted successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
);

/**
 * @route POST /api/creator/referral-links/product
 * @desc Generate referral link for product
 * @access Private (Creator - Approved)
 */
router.post(
  '/referral-links/product',
  authenticateCreator,
  creatorApproved,
  async (req, res) => {
    try {
      const { productId, productName, productImage, productUrl } = req.body;
      const creatorId = req.creator.id;

      if (!productId || !productName || !productUrl) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields',
        });
      }

      // Create affiliate link
      const linkResult = await AffiliateService.createAffiliateLink(
        creatorId,
        {
          productId,
          productName,
          productImage,
          productUrl,
          commission: 0,
        },
        'store'
      );

      if (!linkResult.success) {
        return res.status(500).json(linkResult);
      }

      // Generate referral link format
      const affiliateCode = linkResult.data.affiliateCode;
      const referralLink = OrderWishlistService.generateReferralLink(
        affiliateCode,
        'product',
        productId
      );

      res.status(201).json({
        success: true,
        data: {
          ...linkResult.data.toJSON(),
          referralLink,
          shortUrl: `priyasa.com/ref/${affiliateCode}`,
        },
        message: 'Referral link generated successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
);

/**
 * @route POST /api/creator/referral-links/wishlist
 * @desc Generate referral link for wishlist
 * @access Private (Creator - Approved)
 */
router.post(
  '/referral-links/wishlist',
  authenticateCreator,
  creatorApproved,
  async (req, res) => {
    try {
      const { wishlistId, wishlistName } = req.body;
      const creatorId = req.creator.id;

      if (!wishlistId) {
        return res.status(400).json({
          success: false,
          error: 'Wishlist ID is required',
        });
      }

      // Create affiliate link for wishlist
      const linkResult = await AffiliateService.createAffiliateLink(
        creatorId,
        {
          productId: `wishlist-${wishlistId}`,
          productName: wishlistName || 'My Wishlist',
          productImage: '',
          productUrl: `${process.env.CREATOR_APP_URL || 'http://localhost:3000'}/wishlist/${wishlistId}`,
          commission: 0,
        },
        'wishlist'
      );

      if (!linkResult.success) {
        return res.status(500).json(linkResult);
      }

      // Generate referral link format
      const affiliateCode = linkResult.data.affiliateCode;
      const referralLink = OrderWishlistService.generateReferralLink(
        affiliateCode,
        'wishlist',
        wishlistId
      );

      res.status(201).json({
        success: true,
        data: {
          ...linkResult.data.toJSON(),
          referralLink,
          shortUrl: `priyasa.com/ref/${affiliateCode}?wishlist=${wishlistId}`,
        },
        message: 'Wishlist referral link generated successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
);

/**
 * ==========================================
 * PRODUCT SEARCH - Search Priyasa store
 * ==========================================
 */

/**
 * @route GET /api/creator/search/products
 * @desc Search products from Priyasa WooCommerce store
 * @access Private (Creator - Approved)
 */
router.get('/search/products', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const { q, category, minPrice, maxPrice, limit = 20, offset = 0 } = req.query;


    const result = await OrderWishlistService.searchProducts(q || '', {
      category,
      minPrice: minPrice ? parseFloat(minPrice) : null,
      maxPrice: maxPrice ? parseFloat(maxPrice) : null,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route GET /api/creator/test/woocommerce
 * @desc Test WooCommerce API connectivity
 * @access Public (for debugging)
 */
router.get('/test/woocommerce', async (req, res) => {
  try {
    const MarketplaceAffiliateService = require('../services/marketplaceAffiliateService');
    
    console.log('[Test] Starting WooCommerce connectivity test...');
    
    // Test with simple product fetch
    const result = await MarketplaceAffiliateService.getWooCommerceProducts('', {
      limit: 1,
      offset: 0
    });

    if (result.success) {
      res.json({
        success: true,
        message: 'WooCommerce API is working correctly',
        data: {
          connected: true,
          total: result.total,
          sampleProduct: result.data?.[0],
          timestamp: new Date().toISOString(),
        }
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'WooCommerce API connection failed',
        error: result.error,
        debug: result.debug,
        timestamp: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.error('[Test] WooCommerce connectivity test error:', error);
    res.status(500).json({
      success: false,
      message: 'Error testing WooCommerce connection',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * @route GET /api/creator/health
 * @desc Check creator API health
 * @access Public
 */
router.get('/health', async (req, res) => {
  res.json({
    success: true,
    service: 'Creator API',
    status: 'operational',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

module.exports = router;
