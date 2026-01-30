const express = require('express');
const router = express.Router();
const AffiliateService = require('../services/affiliateService');
const MarketplaceAffiliateService = require('../services/marketplaceAffiliateService');
const { authenticateCreator } = require('../middlewares/authMiddleware');
const creatorApproved = require('../middlewares/creatorApproved');

/**
 * @route GET /api/affiliate/my-links
 * @desc Get all affiliate links for creator with analytics
 * @access Private (Creator - Approved)
 */
router.get('/my-links', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const creatorId = req.creator.id;
    const { status, source } = req.query;

    const result = await AffiliateService.getCreatorAffiliateLinks(creatorId, {
      status,
      source,
    });

    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route GET /api/affiliate/analytics
 * @desc Get affiliate analytics for creator dashboard
 * @access Private (Creator - Approved)
 */
router.get('/analytics', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const creatorId = req.creator.id;

    const result = await AffiliateService.getAnalytics(creatorId);

    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * MARKETPLACE PRODUCT ENDPOINTS (Priyasa WooCommerce Store)
 */

/**
 * @route GET /api/affiliate/search/products
 * @desc Search products from Priyasa WooCommerce store
 * @access Private (Creator - Approved)
 */
router.get('/search/products', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const { q, limit = 20, offset = 0, category } = req.query;

    // If no query and no category, return featured products
    if ((!q || q.trim().length === 0) && !category) {
      const result = await MarketplaceAffiliateService.getFeaturedProducts({
        limit: parseInt(limit),
      });
      return res.json(result);
    }

    // Search by query or category
    if (category) {
      const result = await MarketplaceAffiliateService.getProductsByCategory(category, {
        limit: parseInt(limit),
        offset: parseInt(offset),
      });
      return res.json(result);
    }

    // Search by query
    const result = await MarketplaceAffiliateService.getWooCommerceProducts(q, {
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
 * @route GET /api/affiliate/categories
 * @desc Get all product categories from Priyasa store
 * @access Private (Creator - Approved)
 */
router.get('/categories', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const result = await MarketplaceAffiliateService.getCategories();
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route GET /api/affiliate/featured
 * @desc Get featured products from Priyasa store
 * @access Private (Creator - Approved)
 */
router.get('/featured', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const result = await MarketplaceAffiliateService.getFeaturedProducts({
      limit: parseInt(limit),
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
 * @route GET /api/affiliate/product/:productId
 * @desc Get product details from Priyasa store
 * @access Private (Creator - Approved)
 */
router.get('/product/:productId', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const { productId } = req.params;
    const result = await MarketplaceAffiliateService.getProductById(productId);
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route GET /api/affiliate/commission/:productId
 * @desc Get commission info for a product
 * @access Private (Creator - Approved)
 */
router.get('/commission/:productId', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const { productId } = req.params;
    const { price = 0 } = req.query;

    const result = await MarketplaceAffiliateService.getCommissionInfo(
      productId,
      parseFloat(price)
    );

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route POST /api/affiliate/generate-link
 * @desc Generate affiliate link for Priyasa product
 * @access Private (Creator - Approved)
 */
router.post('/generate-link', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const { productId, productName, productImage, productUrl, source = 'store' } = req.body;
    const creatorId = req.creator.id;

    if (!productId || !productName || !productUrl) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: productId, productName, productUrl',
      });
    }

    // Get commission info
    const commissionResult = await MarketplaceAffiliateService.getCommissionInfo(productId, 0);

    const result = await AffiliateService.createAffiliateLink(
      creatorId,
      {
        productId,
        productName,
        productImage,
        productUrl,
        commission: commissionResult.commission || 0,
      },
      source || 'store'
    );

    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route GET /ref/:affiliateCode
 * @desc Track click and redirect to product
 * @access Public
 */
router.get('/:affiliateCode', async (req, res) => {
  try {
    const { affiliateCode } = req.params;
    const source = req.query.source || 'direct';
    const ipAddress = req.ip;
    const userAgent = req.get('user-agent');

    const result = await AffiliateService.trackClick(affiliateCode, source, ipAddress, userAgent);

    if (result.success) {
      // Redirect to product URL
      res.redirect(result.data.productUrl);
    } else {
      res.status(404).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;