const express = require('express');
const router = express.Router();
const OrderWishlistService = require('../services/orderWishlistService');
const AffiliateService = require('../services/affiliateService');
const { authenticateCreator } = require('../middlewares/authMiddleware');
const creatorApproved = require('../middlewares/creatorApproved');

/**
 * ==========================================
 * ORDERS ENDPOINTS (from WooCommerce)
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
 * WISHLIST ENDPOINTS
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
 * REFERRAL LINK GENERATION
 * ==========================================
 */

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
 * PRODUCT SEARCH ENDPOINTS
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

module.exports = router;
