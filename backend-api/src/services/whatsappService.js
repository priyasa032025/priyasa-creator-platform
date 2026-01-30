const axios = require('axios');

const PHONE_NUMBER_ID = process.env.META_PHONE_NUMBER_ID;
const WHATSAPP_TOKEN = process.env.META_WHATSAPP_TOKEN;
const PRIYASA_BASE_URL = process.env.PRIYASA_BASE_URL || 'https://priyasa.com';

class WhatsappService {
  static getApiUrl() {
    if (!PHONE_NUMBER_ID) throw new Error('META_PHONE_NUMBER_ID not configured');
    return `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;
  }

  /**
   * Parse template parameter placeholders with order/customer data
   * Supports: {customer_name}, {order_id}, {order_total}, {order_date}, {billing_phone}, {site_name}, {tracking_url}
   */
  static parseParam(placeholder, order = null) {
    const ph = (placeholder || '').trim();
    
    switch (ph) {
      case '{customer_name}':
        return order ? (order.customerName || order.customerEmail || 'Customer') : 'Customer';
      
      case '{order_id}':
        return order ? String(order.id || order.orderId || '') : '';
      
      case '{order_total}':
        if (order && order.total) {
          const currency = order.currency || 'INR';
          const formatted = parseFloat(order.total).toFixed(2);
          return `${currency} ${formatted}`;
        }
        return '';
      
      case '{order_date}':
        if (order && order.createdAt) {
          const date = new Date(order.createdAt);
          return date.toLocaleDateString('en-IN');
        }
        return '';
      
      case '{billing_phone}':
        return order ? (order.billingPhone || order.phone || '') : '';
      
      case '{payment_method}':
        return order ? (order.paymentMethod || '') : '';
      
      case '{tracking_url}':
        if (order) {
          return `${PRIYASA_BASE_URL}/?view-order=${order.id || order.orderId}`;
        }
        return '';
      
      case '{site_name}':
        return 'Priyasa';
      
      default:
        // Remove curly braces if present
        return ph.replace(/[{}]/g, '');
    }
  }

  /**
   * Build template components with parameters (Meta WhatsApp API v21.0 format)
   */
  static buildComponents(templateName, paramsArray = [], order = null) {
    const components = [];

    // Build body component with parameter substitution
    if (paramsArray && paramsArray.length > 0) {
      const bodyParams = paramsArray.map((param) => ({
        type: 'text',
        text: String(this.parseParam(param, order)),
      }));

      components.push({
        type: 'body',
        parameters: bodyParams,
      });
    }

    return components;
  }

  static async sendTemplate(phone, templateName, params = [], language = 'en_US', order = null) {
    if (!WHATSAPP_TOKEN) throw new Error('META_WHATSAPP_TOKEN not configured');

    const body = {
      messaging_product: 'whatsapp',
      to: String(phone).replace(/\D/g, ''),
      type: 'template',
      template: {
        name: templateName,
        language: { code: language },
      },
    };

    // Build components with parameter parsing
    if (params && params.length > 0) {
      body.template.components = this.buildComponents(templateName, params, order);
    }

    const url = this.getApiUrl();

    const res = await axios.post(url, body, {
      headers: {
        Authorization: `Bearer ${WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });

    return res.data;
  }

  static async sendText(phone, text) {
    if (!WHATSAPP_TOKEN) throw new Error('META_WHATSAPP_TOKEN not configured');
    const url = this.getApiUrl();
    const body = {
      messaging_product: 'whatsapp',
      to: String(phone).replace(/\D/g, ''),
      type: 'text',
      text: { body: text },
    };

    const res = await axios.post(url, body, {
      headers: {
        Authorization: `Bearer ${WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });

    return res.data;
  }
}

module.exports = WhatsappService;
const twilio = require('twilio');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

class OTPService {
  constructor() {
    this.client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
    this.twilioPhone = process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+1234567890';
  }

  // Generate a random 6-digit OTP
  static generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // Hash OTP for storage (security best practice)
  static hashOTP(otp) {
    return bcrypt.hashSync(otp, 10);
  }

  // Verify OTP against hashed OTP
  static verifyOTP(otp, hashedOTP) {
    return bcrypt.compareSync(otp, hashedOTP);
  }

  // Get OTP expiry time (10 min from now)
  static getOTPExpiry(minutes = 10) {
    return new Date(Date.now() + minutes * 60 * 1000);
  }

  // Check if OTP is expired
  static isOTPExpired(expiryTime) {
    return new Date() > expiryTime;
  }

  // Check max attempts
  static isMaxAttemptsExceeded(attempts, maxAttempts = 5) {
    return attempts >= maxAttempts;
  }

  // Send OTP via WhatsApp
  async sendWhatsAppOTP(phoneNumber, otp) {
    try {
      // Format phone number (ensure it starts with +91 for India)
      const formattedPhone = phoneNumber.startsWith('+')
        ? phoneNumber
        : `+91${phoneNumber}`;

      const message = await this.client.messages.create({
        from: this.twilioPhone,
        to: `whatsapp:${formattedPhone}`,
        body: `🔐 Your Priyasa OTP is: ${otp}\n\nValid for 10 minutes. Do not share this code.`,
      });

      console.log(`✅ WhatsApp OTP sent to ${formattedPhone} - SID: ${message.sid}`);
      return {
        success: true,
        messageSid: message.sid,
        phone: formattedPhone,
      };
    } catch (error) {
      console.error('❌ WhatsApp OTP send error:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Send OTP via SMS (fallback)
  async sendSMSOTP(phoneNumber, otp) {
    try {
      const formattedPhone = phoneNumber.startsWith('+')
        ? phoneNumber
        : `+91${phoneNumber}`;

      const message = await this.client.messages.create({
        from: process.env.TWILIO_PHONE,
        to: formattedPhone,
        body: `Your Priyasa OTP is: ${otp}. Valid for 10 minutes.`,
      });

      console.log(`✅ SMS OTP sent to ${formattedPhone} - SID: ${message.sid}`);
      return {
        success: true,
        messageSid: message.sid,
        phone: formattedPhone,
      };
    } catch (error) {
      console.error('❌ SMS OTP send error:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = OTPService;
