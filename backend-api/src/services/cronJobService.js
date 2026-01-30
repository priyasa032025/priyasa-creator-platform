const WalletService = require('./walletService');

/**
 * Cron Job Service for Affiliate Order Processing
 * Processes pending affiliate orders and credits wallet daily
 */
class CronJobService {
  /**
   * Initialize cron jobs
   */
  static initializeCronJobs() {
    // Process pending affiliate orders every hour
    this.processPendingOrdersHourly();

    // Log status every 6 hours
    this.logStatusPeriodically();

    console.log('✅ Cron jobs initialized');
  }

  /**
   * Process pending orders every hour
   */
  static processPendingOrdersHourly() {
    // In production, use 'node-cron' package
    // For now, using setInterval for demonstration
    setInterval(async () => {
      try {
        console.log(`⏰ Processing pending affiliate orders at ${new Date().toISOString()}`);
        const result = await WalletService.processPendingOrders();

        if (result.success) {
          console.log(`✅ Processed: ${result.data.processed}, Failed: ${result.data.failed}`);
          console.log(result.data.message);
        } else {
          console.error('❌ Error processing orders:', result.error);
        }
      } catch (error) {
        console.error('❌ Cron job error:', error.message);
      }
    }, 60 * 60 * 1000); // Every hour
  }

  /**
   * Log cron job status periodically
   */
  static logStatusPeriodically() {
    setInterval(() => {
      console.log(`📊 Cron job status check at ${new Date().toISOString()}`);
    }, 6 * 60 * 60 * 1000); // Every 6 hours
  }

  /**
   * Manual trigger for processing (for testing)
   */
  static async manualTrigger() {
    console.log('🚀 Manual trigger for processing pending orders');
    return await WalletService.processPendingOrders();
  }
}

module.exports = CronJobService;
