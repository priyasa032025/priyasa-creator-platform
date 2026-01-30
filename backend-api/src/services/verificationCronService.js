const cron = require('node-cron');
const AffiliateOrder = require('../models/AffiliateOrder');
const WooCommerceWebhookService = require('./woocommerceWebhookService');

/**
 * Cron Job Service for 7-Day Affiliate Credit Verification
 * Runs daily to check for orders that have completed 7-day verification period
 */

class VerificationCronService {
  static cronJob = null;

  /**
   * Start the cron job
   * Runs daily at 2 AM
   */
  static startVerificationCron() {
    try {
      // Schedule to run daily at 2 AM
      this.cronJob = cron.schedule('0 2 * * *', async () => {
        console.log('[CRON] Starting 7-day verification check...');
        await this.processVerificationQueue();
      });

      console.log('[CRON] 7-day verification cron job started (runs daily at 2 AM)');
      return { success: true, message: 'Cron job started' };
    } catch (error) {
      console.error('[CRON] Error starting cron job:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Stop the cron job
   */
  static stopVerificationCron() {
    try {
      if (this.cronJob) {
        this.cronJob.stop();
        this.cronJob = null;
        console.log('[CRON] 7-day verification cron job stopped');
        return { success: true, message: 'Cron job stopped' };
      }
      return { success: false, message: 'Cron job not running' };
    } catch (error) {
      console.error('[CRON] Error stopping cron job:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Process verification queue
   * Finds all orders that are due for credit finalization
   */
  static async processVerificationQueue() {
    try {
      console.log('[CRON] Processing affiliate order verification queue...');

      // Find all orders with:
      // 1. status = 'completed'
      // 2. walletCreditStatus = 'pending'
      // 3. verificationDueDate <= now
      const currentDate = new Date();

      const pendingOrders = await AffiliateOrder.findAll({
        where: {
          status: 'completed',
          walletCreditStatus: 'pending',
          verificationDueDate: {
            [require('sequelize').Op.lte]: currentDate,
          },
        },
        limit: 100, // Process max 100 at a time to avoid overload
      });

      console.log(
        `[CRON] Found ${pendingOrders.length} orders ready for credit finalization`
      );

      if (pendingOrders.length === 0) {
        console.log('[CRON] No pending orders to process');
        return { success: true, processed: 0 };
      }

      let successful = 0;
      let failed = 0;

      for (const order of pendingOrders) {
        try {
          const result = await WooCommerceWebhookService.verifyAndFinalizeCredit(
            order.id
          );

          if (result.success) {
            successful++;
            console.log(
              `[CRON] ✓ Finalized credit for order ${order.externalOrderId}`
            );
          } else {
            failed++;
            console.warn(
              `[CRON] ✗ Failed to finalize credit for order ${order.externalOrderId}: ${result.message}`
            );
          }
        } catch (error) {
          failed++;
          console.error(
            `[CRON] Exception processing order ${order.externalOrderId}:`,
            error.message
          );
        }

        // Add small delay to prevent overwhelming the database
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      console.log(
        `[CRON] Verification complete - Successful: ${successful}, Failed: ${failed}`
      );

      return {
        success: true,
        processed: successful,
        failed,
      };
    } catch (error) {
      console.error('[CRON] Error in verification queue processing:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Manual trigger for verification (for testing/admin purposes)
   */
  static async manualVerificationRun() {
    try {
      console.log('[MANUAL] Starting manual verification run...');
      return await this.processVerificationQueue();
    } catch (error) {
      console.error('[MANUAL] Error in manual verification run:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get current pending orders that are waiting for verification
   */
  static async getPendingVerifications() {
    try {
      const currentDate = new Date();

      const pending = await AffiliateOrder.findAll({
        where: {
          status: 'completed',
          walletCreditStatus: 'pending',
        },
        attributes: [
          'id',
          'externalOrderId',
          'creatorId',
          'amount',
          'commissionAmount',
          'verificationDueDate',
          'completedAt',
          'createdAt',
        ],
        raw: true,
      });

      // Add days remaining to each order
      const withDetails = pending.map((order) => {
        const daysRemaining = Math.ceil(
          (new Date(order.verificationDueDate) - currentDate) / (1000 * 60 * 60 * 24)
        );
        return {
          ...order,
          daysRemaining,
          isReadyForCredit: daysRemaining <= 0,
        };
      });

      return {
        success: true,
        total: withDetails.length,
        readyForCredit: withDetails.filter((o) => o.isReadyForCredit).length,
        data: withDetails,
      };
    } catch (error) {
      console.error('Error fetching pending verifications:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get verification stats
   */
  static async getVerificationStats() {
    try {
      const currentDate = new Date();

      // Orders by status
      const stats = await AffiliateOrder.findAll({
        attributes: [
          'walletCreditStatus',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
          [
            require('sequelize').fn('SUM', require('sequelize').col('commissionAmount')),
            'totalAmount',
          ],
        ],
        group: ['walletCreditStatus'],
        raw: true,
      });

      return {
        success: true,
        stats,
      };
    } catch (error) {
      console.error('Error getting verification stats:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = VerificationCronService;
