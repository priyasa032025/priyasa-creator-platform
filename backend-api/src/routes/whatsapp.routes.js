const express = require('express');
const router = express.Router();
const WhatsappTemplate = require('../models/WhatsappTemplate');
const WhatsappService = require('../services/whatsappService');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const WhatsappMapping = require('../models/WhatsappMapping');
const WhatsappConfirmation = require('../models/WhatsappConfirmation');

// List templates
router.get('/templates', async (req, res) => {
  try {
    const templates = await WhatsappTemplate.findAll({ order: [['createdAt', 'DESC']] });
    res.json({ success: true, data: templates });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create template mapping
router.post('/templates', async (req, res) => {
  try {
    const { name, eventType, templateName, language, defaultParams } = req.body;
    if (!name || !eventType || !templateName) return res.status(400).json({ success: false, error: 'Missing required fields' });

    const tpl = await WhatsappTemplate.create({ name, eventType, templateName, language: language || 'en_US', defaultParams: defaultParams || [] });
    res.status(201).json({ success: true, data: tpl });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update template
router.put('/templates/:id', async (req, res) => {
  try {
    const tpl = await WhatsappTemplate.findByPk(req.params.id);
    if (!tpl) return res.status(404).json({ success: false, error: 'Template not found' });
    await tpl.update(req.body);
    res.json({ success: true, data: tpl });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete template
router.delete('/templates/:id', async (req, res) => {
  try {
    const tpl = await WhatsappTemplate.findByPk(req.params.id);
    if (!tpl) return res.status(404).json({ success: false, error: 'Template not found' });
    await tpl.destroy();
    res.json({ success: true, message: 'Deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Helper: fetch customer phone from WooCommerce by customer id
async function fetchCustomerPhoneByWooId(customerId) {
  try {
    const url = `${process.env.WOOCOMMERCE_API_URL}/customers/${customerId}`;
    const res = await axios.get(url, {
      auth: {
        username: process.env.WOOCOMMERCE_API_KEY,
        password: process.env.WOOCOMMERCE_API_SECRET,
      },
    });
    // WooCommerce customer -> billing.phone
    return res.data.billing?.phone || res.data.phone || null;
  } catch (err) {
    return null;
  }
}

// Manual notify endpoint - can be called from Next.js portal or anywhere
router.post('/notify', async (req, res) => {
  try {
    const { phone, wcCustomerId, templateName, params, message } = req.body;
    let toPhone = phone;
    if (!toPhone && wcCustomerId) {
      toPhone = await fetchCustomerPhoneByWooId(wcCustomerId);
    }

    if (!toPhone) return res.status(400).json({ success: false, error: 'Phone number required' });

    let result;
    if (templateName) {
      result = await WhatsappService.sendTemplate(toPhone, templateName, params || []);
    } else if (message) {
      result = await WhatsappService.sendText(toPhone, message);
    } else {
      return res.status(400).json({ success: false, error: 'templateName or message required' });
    }

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Public webhook for WooCommerce order events
router.post('/webhook/order', async (req, res) => {
  try {
    const payload = req.body;
    const order = payload.order || payload;
    const status = order.status || order.order_status || null;
    const orderId = order.id || order.order_id || null;
    const phone = order.billing?.phone || order.billing_phone || order.customer?.billing?.phone || null;

    if (!orderId) return res.status(200).json({ success: false, error: 'No order id in payload' });

    // Look up mapping for order_created event
    const mapping = await WhatsappMapping.findOne({ where: { eventType: 'order_created', active: true } });
    if (!mapping) {
      // fallback to generic order_status template
      const tpl = await WhatsappTemplate.findOne({ where: { eventType: 'order_status', active: true } });
      if (!tpl || !phone) return res.status(200).json({ success: false, error: 'No template or phone available' });

      const params = Array.isArray(tpl.defaultParams) ? [...tpl.defaultParams] : [];
      if (status) params.push(status);
      if (orderId) params.push(orderId);
      await WhatsappService.sendTemplate(phone, tpl.templateName, params, tpl.language);
      return res.json({ success: true, message: 'Notification queued' });
    }

    const tpl = await WhatsappTemplate.findByPk(mapping.templateId);
    if (!tpl || !phone) return res.status(200).json({ success: false, error: 'No template or phone available' });

    // Create confirmation token for this order
    const token = uuidv4();
    await WhatsappConfirmation.create({ orderId: String(orderId), token, status: 'pending', metadata: { webhook: order } });

    const params = Array.isArray(tpl.defaultParams) ? [...tpl.defaultParams] : [];
    const confirmUrl = `${process.env.CREATOR_APP_URL || 'http://localhost:3000'}/whatsapp/confirm?token=${token}`;
    params.push(confirmUrl);

    await WhatsappService.sendTemplate(phone, tpl.templateName, params, tpl.language);

    return res.json({ success: true, message: 'Confirmation sent' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Public confirmation endpoint (customer clicks link)
router.get('/confirm', async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) return res.status(400).send('Missing token');

    const record = await WhatsappConfirmation.findOne({ where: { token } });
    if (!record) return res.status(404).send('Invalid or expired token');

    if (record.status !== 'pending') return res.status(200).send(`Already ${record.status}`);

    const orderId = record.orderId;
    const url = `${process.env.WOOCOMMERCE_API_URL}/orders/${orderId}`;
    try {
      await axios.put(url, { status: 'processing' }, { auth: { username: process.env.WOOCOMMERCE_API_KEY, password: process.env.WOOCOMMERCE_API_SECRET } });
    } catch (err) {
      console.error('WooCommerce update failed', err?.message || err);
    }

    await record.update({ status: 'confirmed' });
    res.send('Order confirmed — thank you!');
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Mapping CRUD
router.get('/mappings', async (req, res) => {
  try {
    const mappings = await WhatsappMapping.findAll({ order: [['createdAt', 'DESC']] });
    res.json({ success: true, data: mappings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/mappings', async (req, res) => {
  try {
    const { eventType, templateId, config } = req.body;
    if (!eventType || !templateId) return res.status(400).json({ success: false, error: 'Missing fields' });
    const map = await WhatsappMapping.create({ eventType, templateId, config: config || {} });
    res.status(201).json({ success: true, data: map });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/mappings/:id', async (req, res) => {
  try {
    const map = await WhatsappMapping.findByPk(req.params.id);
    if (!map) return res.status(404).json({ success: false, error: 'Not found' });
    await map.update(req.body);
    res.json({ success: true, data: map });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/mappings/:id', async (req, res) => {
  try {
    const map = await WhatsappMapping.findByPk(req.params.id);
    if (!map) return res.status(404).json({ success: false, error: 'Not found' });
    await map.destroy();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;

module.exports = router;
