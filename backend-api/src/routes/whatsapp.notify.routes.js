/**
 * WhatsApp Notification API Routes
 * Endpoints for sending notifications via WhatsApp
 * 
 * Base URL: /api/whatsapp/notify
 */

const express = require('express');
const router = express.Router();
const AdvancedWhatsappService = require('../services/advancedWhatsappService');
const { v4: uuidv4 } = require('uuid');

// ============================================================================
// OTP ENDPOINTS
// ============================================================================

/**
 * POST /api/whatsapp/notify/otp/send
 * Send OTP via WhatsApp
 * 
 * Body:
 * {
 *   "phoneNumber": "+919876543210",
 *   "otp": "123456",
 *   "recipientType": "creator" | "admin" (optional)
 * }
 */
router.post('/otp/send', async (req, res) => {
  try {
    const { phoneNumber, otp, recipientType = 'creator' } = req.body;

    // Validation
    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        error: 'Phone number is required'
      });
    }

    if (!otp) {
      return res.status(400).json({
        success: false,
        error: 'OTP is required'
      });
    }

    const result = await AdvancedWhatsappService.sendOTP(phoneNumber, otp, recipientType);

    res.status(result.success ? 200 : 400).json({
      success: result.success,
      messageId: result.messageId,
      phoneNumber,
      error: result.error || null
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/whatsapp/notify/otp/verify
 * Verify OTP submitted by user
 * 
 * Body:
 * {
 *   "phoneNumber": "+919876543210",
 *   "submittedOTP": "123456",
 *   "storedOTP": "123456"
 * }
 */
router.post('/otp/verify', async (req, res) => {
  try {
    const { phoneNumber, submittedOTP, storedOTP } = req.body;

    if (!phoneNumber || !submittedOTP || !storedOTP) {
      return res.status(400).json({
        success: false,
        error: 'Phone number, submitted OTP, and stored OTP are required'
      });
    }

    const result = await AdvancedWhatsappService.verifyOTP(phoneNumber, submittedOTP, storedOTP);

    res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// ORDER STATUS ENDPOINTS
// ============================================================================

/**
 * POST /api/whatsapp/notify/order/status
 * Send order status change notification
 * 
 * Body:
 * {
 *   "orderId": "order-123",
 *   "phoneNumber": "+919876543210",
 *   "customerName": "John Doe",
 *   "status": "shipped|completed|processing|pending|cancelled|failed",
 *   "total": "5000.00",
 *   "billingPhone": "+919876543210" (optional)
 * }
 */
router.post('/order/status', async (req, res) => {
  try {
    const { orderId, phoneNumber, customerName, status, total, billingPhone } = req.body;

    if (!orderId || !status) {
      return res.status(400).json({
        success: false,
        error: 'Order ID and status are required'
      });
    }

    const order = {
      id: orderId,
      orderId,
      phoneNumber: phoneNumber || billingPhone,
      customerName: customerName || 'Customer',
      total: total || '0',
      status
    };

    const result = await AdvancedWhatsappService.sendOrderStatusNotification(order, status);

    res.status(result.success ? 200 : 400).json({
      success: result.success,
      orderId,
      status,
      messageId: result.messageId,
      error: result.error || null
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/whatsapp/notify/order/webhook
 * WooCommerce webhook trigger for order status changes
 * Called by WooCommerce when order status changes
 * 
 * Body (WooCommerce webhook data):
 * {
 *   "id": 123,
 *   "status": "completed",
 *   "customer": {
 *     "first_name": "John",
 *     "last_name": "Doe",
 *     "phone": "+919876543210",
 *     "email": "john@example.com"
 *   },
 *   "total": "5000.00",
 *   "billing": {
 *     "phone": "+919876543210"
 *   }
 * }
 */
router.post('/order/webhook', async (req, res) => {
  try {
    const order = req.body;

    const phone = order.customer?.phone || order.billing?.phone || order.phoneNumber;
    if (!phone) {
      return res.status(400).json({
        success: false,
        error: 'No phone number found in webhook data'
      });
    }

    const orderData = {
      id: order.id,
      orderId: order.id,
      phoneNumber: phone,
      customerName: `${order.customer?.first_name || ''} ${order.customer?.last_name || ''}`.trim(),
      total: order.total,
      status: order.status,
      billingPhone: phone
    };

    const result = await AdvancedWhatsappService.sendOrderStatusNotification(orderData, order.status);

    res.json({
      success: result.success,
      orderId: order.id,
      status: order.status,
      messageId: result.messageId,
      error: result.error || null,
      message: 'Webhook processed'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// LAUNCH OFFER ENDPOINTS
// ============================================================================

/**
 * POST /api/whatsapp/notify/offer/launch
 * Send new launch offer notification
 * 
 * Body:
 * {
 *   "phoneNumber": "+919876543210",
 *   "productName": "Premium Cosmetics",
 *   "discount": "50%",
 *   "validUntil": "31 Jan 2026",
 *   "productUrl": "https://example.com/product/123"
 * }
 */
router.post('/offer/launch', async (req, res) => {
  try {
    const { phoneNumber, productName, discount, validUntil, productUrl } = req.body;

    if (!phoneNumber || !productName) {
      return res.status(400).json({
        success: false,
        error: 'Phone number and product name are required'
      });
    }

    const offerData = {
      productName,
      discount: discount || 'Special Offer',
      validUntil: validUntil || 'Limited Time',
      productUrl: productUrl || 'https://priyasa.com'
    };

    const result = await AdvancedWhatsappService.sendLaunchOfferNotification(phoneNumber, offerData);

    res.status(result.success ? 200 : 400).json({
      success: result.success,
      productName,
      phoneNumber,
      messageId: result.messageId,
      error: result.error || null
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/whatsapp/notify/offer/bulk
 * Send launch offer to multiple creators
 * 
 * Body:
 * {
 *   "recipients": [
 *     "+919876543210",
 *     "+919876543211",
 *     "+919876543212"
 *   ],
 *   "productName": "Premium Cosmetics",
 *   "discount": "50%",
 *   "validUntil": "31 Jan 2026",
 *   "productUrl": "https://example.com/product/123"
 * }
 */
router.post('/offer/bulk', async (req, res) => {
  try {
    const { recipients, productName, discount, validUntil, productUrl } = req.body;

    if (!recipients || recipients.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one recipient phone number is required'
      });
    }

    if (!productName) {
      return res.status(400).json({
        success: false,
        error: 'Product name is required'
      });
    }

    const results = [];
    for (const phone of recipients) {
      try {
        const offerData = {
          productName,
          discount: discount || 'Special Offer',
          validUntil: validUntil || 'Limited Time',
          productUrl: productUrl || 'https://priyasa.com'
        };

        const result = await AdvancedWhatsappService.sendLaunchOfferNotification(phone, offerData);
        results.push({
          phoneNumber: phone,
          success: result.success,
          messageId: result.messageId,
          error: result.error
        });

        // Small delay between sends
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        results.push({
          phoneNumber: phone,
          success: false,
          error: error.message
        });
      }
    }

    const successful = results.filter(r => r.success).length;
    res.json({
      success: true,
      total: recipients.length,
      sent: successful,
      failed: recipients.length - successful,
      results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// CUSTOM MESSAGE ENDPOINTS
// ============================================================================

/**
 * POST /api/whatsapp/notify/message/send
 * Send custom text message
 * 
 * Body:
 * {
 *   "phoneNumber": "+919876543210",
 *   "message": "Hello! This is a test message",
 *   "messageType": "text" (default) | "template"
 * }
 */
router.post('/message/send', async (req, res) => {
  try {
    const { phoneNumber, message, messageType = 'text' } = req.body;

    if (!phoneNumber || !message) {
      return res.status(400).json({
        success: false,
        error: 'Phone number and message are required'
      });
    }

    if (message.length > 1024) {
      return res.status(400).json({
        success: false,
        error: 'Message must be less than 1024 characters'
      });
    }

    const result = await AdvancedWhatsappService.sendCustomMessage(phoneNumber, message, messageType);

    res.status(result.success ? 200 : 400).json({
      success: result.success,
      phoneNumber,
      messageType,
      messageId: result.messageId,
      error: result.error || null
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/whatsapp/notify/message/bulk
 * Send custom message to multiple recipients
 * 
 * Body:
 * {
 *   "recipients": [
 *     "+919876543210",
 *     "+919876543211"
 *   ],
 *   "message": "Hello! This is a broadcast message",
 *   "messageType": "text"
 * }
 */
router.post('/message/bulk', async (req, res) => {
  try {
    const { recipients, message, messageType = 'text' } = req.body;

    if (!recipients || recipients.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one recipient is required'
      });
    }

    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    const results = [];
    for (const phone of recipients) {
      try {
        const result = await AdvancedWhatsappService.sendCustomMessage(phone, message, messageType);
        results.push({
          phoneNumber: phone,
          success: result.success,
          messageId: result.messageId,
          error: result.error
        });

        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        results.push({
          phoneNumber: phone,
          success: false,
          error: error.message
        });
      }
    }

    const successful = results.filter(r => r.success).length;
    res.json({
      success: true,
      total: recipients.length,
      sent: successful,
      failed: recipients.length - successful,
      results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// MESSAGE STATUS ENDPOINT
// ============================================================================

/**
 * GET /api/whatsapp/notify/message/:messageId/status
 * Check delivery status of a message
 */
router.get('/message/:messageId/status', async (req, res) => {
  try {
    const { messageId } = req.params;

    if (!messageId) {
      return res.status(400).json({
        success: false,
        error: 'Message ID is required'
      });
    }

    const result = await AdvancedWhatsappService.getMessageStatus(messageId);

    res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// WEBHOOK RECEIVER (For incoming messages from Meta)
// ============================================================================

/**
 * POST /api/whatsapp/notify/webhook/receive
 * Receives incoming WhatsApp messages from Meta webhook
 * Configure this URL in Meta Business App
 */
router.post('/webhook/receive', async (req, res) => {
  try {
    const { entry } = req.body;

    if (!entry || !entry[0]) {
      return res.status(200).json({ received: true });
    }

    const changes = entry[0].changes;
    if (!changes || !changes[0]) {
      return res.status(200).json({ received: true });
    }

    const messages = changes[0].value.messages;
    if (!messages) {
      return res.status(200).json({ received: true });
    }

    // Process incoming messages
    for (const msg of messages) {
      await AdvancedWhatsappService.handleIncomingMessage({
        from: msg.from,
        type: msg.type,
        text: msg.text,
        timestamp: msg.timestamp
      });
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook Error:', error.message);
    res.status(200).json({ received: true }); // Always return 200 to acknowledge receipt
  }
});

/**
 * GET /api/whatsapp/notify/webhook/verify
 * Webhook verification for Meta (challenge-response)
 */
router.get('/webhook/verify', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || 'priyasa-whatsapp-verify-token';

  if (mode === 'subscribe' && token === verifyToken) {
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * GET /api/whatsapp/notify/health
 * Health check endpoint
 */
router.get('/health', async (req, res) => {
  try {
    const hasToken = !!process.env.META_WHATSAPP_TOKEN;
    const hasPhoneId = !!process.env.META_PHONE_NUMBER_ID;

    res.json({
      success: true,
      status: 'WhatsApp Notification Service Ready',
      configured: {
        token: hasToken,
        phoneId: hasPhoneId,
        ready: hasToken && hasPhoneId
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
