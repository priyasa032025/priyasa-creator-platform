/**
 * Advanced WhatsApp Notification Service
 * Handles: OTP, Order Status, Launch Offers, Custom Messages
 * Integrates with WooCommerce webhooks
 */

const axios = require('axios');
const AuditLog = require('../models/AuditLog');
const { v4: uuidv4 } = require('uuid');

const PHONE_NUMBER_ID = process.env.META_PHONE_NUMBER_ID;
const WHATSAPP_TOKEN = process.env.META_WHATSAPP_TOKEN;
const WHATSAPP_BASE_URL = process.env.WHATSAPP_BASE_URL || 'https://graph.facebook.com/v21.0';

class AdvancedWhatsappService {
  /**
   * Send OTP via WhatsApp
   * @param {string} phoneNumber - Recipient phone (with country code)
   * @param {string} otp - OTP code to send
   * @param {string} recipientType - 'creator' or 'admin'
   */
  static async sendOTP(phoneNumber, otp, recipientType = 'creator') {
    try {
      const cleanPhone = String(phoneNumber).replace(/\D/g, '');
      
      const message = {
        messaging_product: 'whatsapp',
        to: cleanPhone,
        type: 'template',
        template: {
          name: 'otp_verification', // Must exist in Meta Business Account
          language: { code: 'en_US' },
          components: [{
            type: 'body',
            parameters: [
              { type: 'text', text: otp },
              { type: 'text', text: '10' } // OTP validity in minutes
            ]
          }]
        }
      };

      const response = await this.sendViaMeta(message);
      
      // Log OTP send attempt
      await AuditLog.create({
        action: 'otp_sent_whatsapp',
        category: 'whatsapp',
        resource: 'otp',
        resourceId: cleanPhone,
        changes: { otp: otp.substring(0, 2) + '***', recipientType },
        status: response.success ? 'success' : 'failure',
        errorMessage: response.error || null,
        adminId: null
      });

      return response;
    } catch (error) {
      console.error('❌ OTP Send Error:', error.message);
      throw error;
    }
  }

  /**
   * Send order status change notification
   * @param {object} order - Order object from database or WooCommerce
   * @param {string} newStatus - New order status (completed, processing, pending, cancelled, failed)
   */
  static async sendOrderStatusNotification(order, newStatus) {
    try {
      if (!order.phoneNumber && !order.billingPhone) {
        throw new Error('No phone number found in order');
      }

      const phone = order.phoneNumber || order.billingPhone;
      const cleanPhone = String(phone).replace(/\D/g, '');
      const customerName = order.customerName || order.billingFirstName || 'Customer';

      let templateName = 'order_status_default';
      let parameters = [];

      // Choose template based on status
      switch (newStatus.toLowerCase()) {
        case 'completed':
        case 'shipped':
          templateName = 'order_shipped'; // Template in Meta account
          parameters = [
            { type: 'text', text: customerName },
            { type: 'text', text: order.id || order.orderId },
            { type: 'text', text: 'https://priyasa.com/track/' + (order.id || order.orderId) }
          ];
          break;

        case 'processing':
          templateName = 'order_confirmed';
          parameters = [
            { type: 'text', text: customerName },
            { type: 'text', text: order.id || order.orderId },
            { type: 'text', text: order.total || '0' }
          ];
          break;

        case 'cancelled':
          templateName = 'order_cancelled';
          parameters = [
            { type: 'text', text: customerName },
            { type: 'text', text: order.id || order.orderId }
          ];
          break;

        case 'failed':
        case 'pending':
          templateName = 'payment_pending';
          parameters = [
            { type: 'text', text: customerName },
            { type: 'text', text: order.id || order.orderId },
            { type: 'text', text: 'https://priyasa.com/complete-payment/' + (order.id || order.orderId) }
          ];
          break;

        default:
          templateName = 'order_status_default';
          parameters = [
            { type: 'text', text: customerName },
            { type: 'text', text: newStatus.toUpperCase() }
          ];
      }

      const message = {
        messaging_product: 'whatsapp',
        to: cleanPhone,
        type: 'template',
        template: {
          name: templateName,
          language: { code: 'en_US' },
          components: [{
            type: 'body',
            parameters
          }]
        }
      };

      const response = await this.sendViaMeta(message);

      // Log status notification
      await AuditLog.create({
        action: 'order_status_notification_sent',
        category: 'whatsapp',
        resource: 'order',
        resourceId: order.id || order.orderId,
        changes: { 
          previousStatus: order.status, 
          newStatus: newStatus,
          template: templateName 
        },
        status: response.success ? 'success' : 'failure',
        errorMessage: response.error || null,
        adminId: null
      });

      return response;
    } catch (error) {
      console.error('❌ Order Status Notification Error:', error.message);
      throw error;
    }
  }

  /**
   * Send new launch offer notification to creators/customers
   * @param {string} recipientPhone - Recipient phone number
   * @param {object} offerData - { offerTitle, discount, validUntil, productName, productUrl }
   */
  static async sendLaunchOfferNotification(recipientPhone, offerData) {
    try {
      const cleanPhone = String(recipientPhone).replace(/\D/g, '');

      const message = {
        messaging_product: 'whatsapp',
        to: cleanPhone,
        type: 'template',
        template: {
          name: 'new_launch_offer', // Template in Meta account
          language: { code: 'en_US' },
          components: [{
            type: 'body',
            parameters: [
              { type: 'text', text: offerData.productName || 'Exclusive Product' },
              { type: 'text', text: offerData.discount || '50%' },
              { type: 'text', text: offerData.validUntil || 'Limited Time' },
              { type: 'text', text: offerData.productUrl || 'https://priyasa.com' }
            ]
          }]
        }
      };

      const response = await this.sendViaMeta(message);

      // Log offer notification
      await AuditLog.create({
        action: 'launch_offer_notification_sent',
        category: 'whatsapp',
        resource: 'offer',
        resourceId: uuidv4(),
        changes: offerData,
        status: response.success ? 'success' : 'failure',
        errorMessage: response.error || null,
        adminId: null
      });

      return response;
    } catch (error) {
      console.error('❌ Launch Offer Notification Error:', error.message);
      throw error;
    }
  }

  /**
   * Send custom text message
   * @param {string} recipientPhone - Recipient phone number
   * @param {string} message - Message text (max 1024 characters)
   * @param {string} messageType - 'text' or 'template'
   */
  static async sendCustomMessage(recipientPhone, message, messageType = 'text') {
    try {
      const cleanPhone = String(recipientPhone).replace(/\D/g, '');

      if (messageType === 'text') {
        const payload = {
          messaging_product: 'whatsapp',
          to: cleanPhone,
          type: 'text',
          text: { body: message }
        };

        return await this.sendViaMeta(payload);
      } else if (messageType === 'template') {
        // For template messages, use a generic custom template
        const payload = {
          messaging_product: 'whatsapp',
          to: cleanPhone,
          type: 'template',
          template: {
            name: 'custom_message',
            language: { code: 'en_US' },
            components: [{
              type: 'body',
              parameters: [{ type: 'text', text: message }]
            }]
          }
        };

        return await this.sendViaMeta(payload);
      }
    } catch (error) {
      console.error('❌ Custom Message Error:', error.message);
      throw error;
    }
  }

  /**
   * Send bulk notifications (to multiple recipients)
   * @param {array} recipients - Array of { phone, name, data }
   * @param {string} templateName - Template name
   * @param {string} notificationType - Type of notification
   */
  static async sendBulkNotifications(recipients, templateName, notificationType) {
    try {
      const results = [];

      for (const recipient of recipients) {
        try {
          const message = {
            messaging_product: 'whatsapp',
            to: String(recipient.phone).replace(/\D/g, ''),
            type: 'template',
            template: {
              name: templateName,
              language: { code: 'en_US' },
              components: recipient.data ? [{
                type: 'body',
                parameters: recipient.data
              }] : []
            }
          };

          const response = await this.sendViaMeta(message);
          results.push({
            phone: recipient.phone,
            success: response.success,
            messageId: response.messageId,
            error: response.error
          });

          // Small delay between bulk sends
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          results.push({
            phone: recipient.phone,
            success: false,
            error: error.message
          });
        }
      }

      return {
        success: true,
        total: recipients.length,
        sent: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        results
      };
    } catch (error) {
      console.error('❌ Bulk Notification Error:', error.message);
      throw error;
    }
  }

  /**
   * Core method to send via Meta WhatsApp API
   * @private
   */
  static async sendViaMeta(payload) {
    try {
      if (!WHATSAPP_TOKEN) {
        throw new Error('META_WHATSAPP_TOKEN not configured');
      }

      if (!PHONE_NUMBER_ID) {
        throw new Error('META_PHONE_NUMBER_ID not configured');
      }

      const url = `${WHATSAPP_BASE_URL}/${PHONE_NUMBER_ID}/messages`;

      const response = await axios.post(url, payload, {
        headers: {
          'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });

      return {
        success: true,
        messageId: response.data?.messages?.[0]?.id,
        data: response.data
      };
    } catch (error) {
      console.error('❌ Meta API Error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message,
        data: error.response?.data
      };
    }
  }

  /**
   * Verify OTP from user
   * Used when user submits OTP code
   */
  static async verifyOTP(phoneNumber, submittedOTP, storedOTP) {
    try {
      const isValid = submittedOTP === storedOTP;

      await AuditLog.create({
        action: 'otp_verification_attempt',
        category: 'whatsapp',
        resource: 'otp',
        resourceId: phoneNumber,
        changes: { 
          submitted: submittedOTP.substring(0, 2) + '***',
          valid: isValid 
        },
        status: isValid ? 'success' : 'failure',
        adminId: null
      });

      return {
        success: isValid,
        message: isValid ? 'OTP verified successfully' : 'Invalid OTP',
        phoneNumber
      };
    } catch (error) {
      console.error('❌ OTP Verification Error:', error.message);
      throw error;
    }
  }

  /**
   * Get delivery status of message
   */
  static async getMessageStatus(messageId) {
    try {
      const url = `${WHATSAPP_BASE_URL}/${messageId}`;

      const response = await axios.get(url, {
        headers: {
          'Authorization': `Bearer ${WHATSAPP_TOKEN}`
        },
        params: {
          fields: 'status,timestamp'
        }
      });

      return {
        success: true,
        messageId,
        status: response.data?.status,
        timestamp: response.data?.timestamp,
        data: response.data
      };
    } catch (error) {
      console.error('❌ Status Check Error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Handle incoming WhatsApp messages (webhook callback)
   */
  static async handleIncomingMessage(messageData) {
    try {
      const { from, type, text, timestamp } = messageData;

      // Store incoming message
      await AuditLog.create({
        action: 'whatsapp_message_received',
        category: 'whatsapp',
        resource: 'message',
        resourceId: from,
        changes: { 
          type,
          message: text?.body || '[Non-text message]',
          timestamp
        },
        status: 'success',
        adminId: null
      });

      return {
        success: true,
        message: 'Message received and stored'
      };
    } catch (error) {
      console.error('❌ Incoming Message Error:', error.message);
      throw error;
    }
  }
}

module.exports = AdvancedWhatsappService;
