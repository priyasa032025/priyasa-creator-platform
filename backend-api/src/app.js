const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'API is running' });
});

// Public referral link handler (must be before /api routes)
app.use('/ref', require('./routes/affiliate.routes'));

// WhatsApp management and notification APIs (templates, manual notify, webhooks)
app.use('/api/whatsapp', require('./routes/whatsapp.routes'));
// WhatsApp advanced notification endpoints (OTP, order status, launch offers)
app.use('/api/whatsapp/notify', require('./routes/whatsapp.notify.routes'));
// Public webhook endpoint for WooCommerce order events (simpler path)
app.use('/webhook/woocommerce/order', require('./routes/whatsapp.notify.routes'));
// WhatsApp template parameter mappings (admin configuration)
app.use('/api/admin/template-mappings', require('./routes/admin.template-mappings.routes'));

app.use('/api/admin', require('./routes/admin.routes'));
app.use('/api/creator', require('./routes/creator.routes'));
app.use('/api/affiliate', require('./routes/affiliate.routes'));
app.use('/api/wallet', require('./routes/wallet.routes'));
app.use('/api/webhook', require('./routes/webhook.routes'));

module.exports = app;
