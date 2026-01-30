const axios = require('axios');
const crypto = require('crypto');
const AffiliateOrder = require('../models/AffiliateOrder');
const Creator = require('../models/Creator');
const WalletTransaction = require('../models/WalletTransaction');

/**
 * WooCommerce Webhook Service
 * Handles webhook callbacks from WooCommerce when orders are created/completed
 */

class WooCommerceWebhookService {
  /**
   * Verify WooCommerce webhook signature
   */
  static verifyWebhookSignature(req, secret) {
    try {
      const hmacHeader = req.headers['x-wc-webhook-signature'];
      const deliveryId = req.headers['x-wc-webhook-id'];
      const timestamp = req.headers['x-wc-webhook-timestamp'];

      if (!hmacHeader || !deliveryId || !timestamp) {
        return false;
      }

      // Prevent replay attacks (webhook should be within 5 minutes)
      const webhookTime = new Date(timestamp).getTime();
      const currentTime = new Date().getTime();
      if (Math.abs(currentTime - webhookTime) > 5 * 60 * 1000) {
        console.warn('Webhook timestamp too old');
        return false;
      }

      // Verify signature
      const body = JSON.stringify(req.body);
      const hash = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('base64');

      return hash === hmacHeader;
    } catch (error) {
      console.error('Error verifying webhook signature:', error.message);
      return false;
    }
  }

  /**
   * Handle WooCommerce order created webhook
   */
  static async handleOrderCreated(orderData) {
    try {
      const {
        id: externalOrderId,
        customer_id,
        status,
        total,
        meta_data,
        line_items,
      } = orderData;

      // Extract affiliate reference from meta data or customer info
      const affiliateMetadata = meta_data?.find(
        (m) => m.key === 'affiliate_code' || m.key === 'referrer_code'
      );

      if (!affiliateMetadata) {
        console.log(`Order ${externalOrderId} has no affiliate reference`);
        return { success: false, message: 'No affiliate reference found' };
      }

      const affiliateCode = affiliateMetadata.value;

      // Find creator by affiliate code
      const AffiliateLink = require('../models/AffiliateLink');
      const affiliateLink = await AffiliateLink.findOne({
        where: { affiliateCode },
      });

      if (!affiliateLink) {
        console.log(`Affiliate link not found for code: ${affiliateCode}`);
        return { success: false, message: 'Affiliate link not found' };
      }

      const creatorId = affiliateLink.creatorId;

      // Get creator details
      const creator = await Creator.findByPk(creatorId);
      if (!creator) {
        return { success: false, message: 'Creator not found' };
      }

      // Calculate commission
      const orderAmount = parseFloat(total);
      const commissionRate = creator.commissionRate || 10;
      const commissionAmount = (orderAmount * commissionRate) / 100;

      // Create affiliate order record with pending status
      // Status will be updated to 'completed' after order is confirmed in WooCommerce
      const affiliateOrder = await AffiliateOrder.create({
        creatorId,
        externalOrderId: String(externalOrderId),
        affiliateLinkId: affiliateLink.id,
        productId: line_items?.[0]?.product_id || 'unknown',
        productName: line_items?.[0]?.name || 'Multiple products',
        amount: orderAmount,
        commissionRate,
        commissionAmount,
        status: 'pending', // Pending until order is confirmed
        walletCreditStatus: 'pending',
        verificationDueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      });

      console.log(`Affiliate order created: ${affiliateOrder.id}`);

      return {
        success: true,
        data: affiliateOrder,
        message: 'Affiliate order tracked for pending verification',
      };
    } catch (error) {
      console.error('Error handling order created webhook:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Handle WooCommerce order completed webhook
   * This triggers immediate credit to wallet (with pending status until 7-day verification)
   */
  static async handleOrderCompleted(orderData) {
    try {
      const { id: externalOrderId, status, total } = orderData;

      // Find the affiliate order
      const affiliateOrder = await AffiliateOrder.findOne({
        where: { externalOrderId: String(externalOrderId) },
      });

      if (!affiliateOrder) {
        console.log(`Affiliate order not found for external order: ${externalOrderId}`);
        return { success: false, message: 'Affiliate order not found' };
      }

      // Update order status
      await affiliateOrder.update({
        status: 'completed',
        completedAt: new Date(),
      });

      // Get creator to update wallet
      const creator = await Creator.findByPk(affiliateOrder.creatorId);
      if (!creator) {
        return { success: false, message: 'Creator not found' };
      }

      // Create wallet transaction with PENDING status
      // This will be finalized after 7-day verification
      const walletTransaction = await WalletTransaction.create({
        creatorId: affiliateOrder.creatorId,
        type: 'credit',
        amount: affiliateOrder.commissionAmount,
        source: 'affiliate',
        sourceId: affiliateOrder.id,
        description: `Commission from order #${externalOrderId} (Pending 7-day verification)`,
        status: 'pending', // IMPORTANT: Pending until 7-day verification
        balanceAfter: creator.totalEarnings, // Will be updated on finalization
      });

      // Update affiliate order wallet credit status
      await affiliateOrder.update({
        walletCreditStatus: 'pending',
      });

      console.log(
        `Wallet transaction created (pending): ${walletTransaction.id} for amount: ${affiliateOrder.commissionAmount}`
      );

      return {
        success: true,
        data: {
          affiliateOrder,
          walletTransaction,
        },
        message: 'Order completed - Commission pending 7-day verification',
      };
    } catch (error) {
      console.error('Error handling order completed webhook:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Handle WooCommerce order cancelled webhook
   * Removes pending credit if order is cancelled
   */
  static async handleOrderCancelled(orderData) {
    try {
      const { id: externalOrderId } = orderData;

      const affiliateOrder = await AffiliateOrder.findOne({
        where: { externalOrderId: String(externalOrderId) },
      });

      if (!affiliateOrder) {
        return { success: false, message: 'Affiliate order not found' };
      }

      // Update order status
      await affiliateOrder.update({
        status: 'cancelled',
        walletCreditStatus: 'failed',
      });

      // Find and mark wallet transaction as failed
      const WalletTransaction = require('../models/WalletTransaction');
      await WalletTransaction.update(
        { status: 'failed' },
        {
          where: {
            sourceId: affiliateOrder.id,
            status: 'pending',
          },
        }
      );

      console.log(`Order cancelled: ${externalOrderId}, wallet credit reversed`);

      return {
        success: true,
        message: 'Order cancelled - Commission credit removed',
      };
    } catch (error) {
      console.error('Error handling order cancelled webhook:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Handle WooCommerce refunded webhook
   * Reverses credit if order is refunded
   */
  static async handleOrderRefunded(orderData) {
    try {
      const { id: externalOrderId, refunds } = orderData;

      const affiliateOrder = await AffiliateOrder.findOne({
        where: { externalOrderId: String(externalOrderId) },
      });

      if (!affiliateOrder) {
        return { success: false, message: 'Affiliate order not found' };
      }

      // Calculate refund amount
      const refundAmount = refunds?.reduce((sum, r) => sum + parseFloat(r.total), 0) || 0;
      const refundedCommission = (refundAmount * affiliateOrder.commissionRate) / 100;

      // Update order status
      await affiliateOrder.update({
        status: 'failed',
        walletCreditStatus: 'failed',
      });

      // Find and update wallet transaction
      const WalletTransaction = require('../models/WalletTransaction');
      const pendingTransaction = await WalletTransaction.findOne({
        where: {
          sourceId: affiliateOrder.id,
          type: 'credit',
        },
      });

      if (pendingTransaction) {
        // Create debit transaction to reverse the credit
        await WalletTransaction.create({
          creatorId: affiliateOrder.creatorId,
          type: 'debit',
          amount: refundedCommission,
          source: 'refund',
          sourceId: affiliateOrder.id,
          description: `Refund reversal for order #${externalOrderId}`,
          status: 'completed',
        });

        // Update original transaction
        await pendingTransaction.update({
          status: 'failed',
        });
      }

      console.log(
        `Order refunded: ${externalOrderId}, commission reversed: ${refundedCommission}`
      );

      return {
        success: true,
        message: 'Order refunded - Commission credit reversed',
      };
    } catch (error) {
      console.error('Error handling order refunded webhook:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Process 7-day verification and finalize pending credits
   */
  static async verifyAndFinalizeCredit(affiliateOrderId) {
    try {
      const affiliateOrder = await AffiliateOrder.findByPk(affiliateOrderId);

      if (!affiliateOrder) {
        return { success: false, message: 'Affiliate order not found' };
      }

      // Check if 7 days have passed
      const currentDate = new Date();
      const verificationDueDate = new Date(affiliateOrder.verificationDueDate);

      if (currentDate < verificationDueDate) {
        return {
          success: false,
          message: 'Verification period not yet complete',
          daysRemaining: Math.ceil((verificationDueDate - currentDate) / (1000 * 60 * 60 * 24)),
        };
      }

      // Verify order status in WooCommerce (optional - can call WC API here)
      // For now, we'll assume if the order reached this point, it's valid

      // Update affiliate order
      await affiliateOrder.update({
        walletCreditStatus: 'credited',
        creditedAt: new Date(),
      });

      // Get wallet transaction
      const WalletTransaction = require('../models/WalletTransaction');
      const walletTransaction = await WalletTransaction.findOne({
        where: {
          sourceId: affiliateOrder.id,
          type: 'credit',
          status: 'pending',
        },
      });

      if (walletTransaction) {
        // Update creator's total earnings
        const creator = await Creator.findByPk(affiliateOrder.creatorId);
        const newBalance = creator.totalEarnings + parseFloat(walletTransaction.amount);

        await creator.update({
          totalEarnings: newBalance,
        });

        // Finalize wallet transaction
        await walletTransaction.update({
          status: 'completed',
          balanceAfter: newBalance,
        });

        console.log(
          `Credit finalized for creator ${affiliateOrder.creatorId}: ${walletTransaction.amount}`
        );
      }

      return {
        success: true,
        message: '7-day verification complete - Commission credited to wallet',
        data: affiliateOrder,
      };
    } catch (error) {
      console.error('Error verifying and finalizing credit:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = WooCommerceWebhookService;
