const express = require('express');
const router = express.Router();
const WooCommerceWebhookService = require('../services/woocommerceWebhookService');
const VerificationCronService = require('../services/verificationCronService');

/**
 * WooCommerce Webhook Routes
 * These endpoints receive webhook callbacks from WooCommerce
 */

/**
 * @route POST /api/webhook/woocommerce/order-created
 * @desc Handle WooCommerce order created webhook
 * @access Public (but verified via signature)
 */
router.post('/woocommerce/order-created', async (req, res) => {
  try {
    const secret = process.env.WOOCOMMERCE_WEBHOOK_SECRET;

    // Verify webhook signature
    if (!WooCommerceWebhookService.verifyWebhookSignature(req, secret)) {
      return res.status(401).json({
        success: false,
        error: 'Invalid webhook signature',
      });
    }

    const result = await WooCommerceWebhookService.handleOrderCreated(req.body);

    if (result.success) {
      res.json({
        success: true,
        message: 'Order tracked successfully',
        data: result.data,
      });
    } else {
      res.json({
        success: false,
        message: result.message || result.error,
      });
    }
  } catch (error) {
    console.error('Webhook error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route POST /api/webhook/woocommerce/order-completed
 * @desc Handle WooCommerce order completed webhook
 * @access Public (but verified via signature)
 */
router.post('/woocommerce/order-completed', async (req, res) => {
  try {
    const secret = process.env.WOOCOMMERCE_WEBHOOK_SECRET;

    // Verify webhook signature
    if (!WooCommerceWebhookService.verifyWebhookSignature(req, secret)) {
      return res.status(401).json({
        success: false,
        error: 'Invalid webhook signature',
      });
    }

    const result = await WooCommerceWebhookService.handleOrderCompleted(req.body);

    if (result.success) {
      res.json({
        success: true,
        message: 'Order completed - commission pending 7-day verification',
        data: result.data,
      });
    } else {
      res.json({
        success: false,
        message: result.message || result.error,
      });
    }
  } catch (error) {
    console.error('Webhook error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route POST /api/webhook/woocommerce/order-cancelled
 * @desc Handle WooCommerce order cancelled webhook
 * @access Public (but verified via signature)
 */
router.post('/woocommerce/order-cancelled', async (req, res) => {
  try {
    const secret = process.env.WOOCOMMERCE_WEBHOOK_SECRET;

    // Verify webhook signature
    if (!WooCommerceWebhookService.verifyWebhookSignature(req, secret)) {
      return res.status(401).json({
        success: false,
        error: 'Invalid webhook signature',
      });
    }

    const result = await WooCommerceWebhookService.handleOrderCancelled(req.body);

    if (result.success) {
      res.json({
        success: true,
        message: result.message,
      });
    } else {
      res.json({
        success: false,
        message: result.message || result.error,
      });
    }
  } catch (error) {
    console.error('Webhook error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route POST /api/webhook/woocommerce/order-refunded
 * @desc Handle WooCommerce order refunded webhook
 * @access Public (but verified via signature)
 */
router.post('/woocommerce/order-refunded', async (req, res) => {
  try {
    const secret = process.env.WOOCOMMERCE_WEBHOOK_SECRET;

    // Verify webhook signature
    if (!WooCommerceWebhookService.verifyWebhookSignature(req, secret)) {
      return res.status(401).json({
        success: false,
        error: 'Invalid webhook signature',
      });
    }

    const result = await WooCommerceWebhookService.handleOrderRefunded(req.body);

    if (result.success) {
      res.json({
        success: true,
        message: result.message,
      });
    } else {
      res.json({
        success: false,
        message: result.message || result.error,
      });
    }
  } catch (error) {
    console.error('Webhook error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * VERIFICATION & ADMIN ENDPOINTS
 */

/**
 * @route GET /api/webhook/verification/pending
 * @desc Get pending orders awaiting 7-day verification
 * @access Admin only
 */
router.get('/verification/pending', async (req, res) => {
  try {
    const result = await VerificationCronService.getPendingVerifications();
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route GET /api/webhook/verification/stats
 * @desc Get verification statistics
 * @access Admin only
 */
router.get('/verification/stats', async (req, res) => {
  try {
    const result = await VerificationCronService.getVerificationStats();
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route POST /api/webhook/verification/manual-run
 * @desc Manually trigger verification run (for testing)
 * @access Admin only
 */
router.post('/verification/manual-run', async (req, res) => {
  try {
    const result = await VerificationCronService.manualVerificationRun();
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;
