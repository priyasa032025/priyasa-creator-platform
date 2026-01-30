const Creator = require('../models/Creator');
const WalletTransaction = require('../models/WalletTransaction');
const AffiliateOrder = require('../models/AffiliateOrder');

class WalletService {
  /**
   * Credit wallet for affiliate order
   */
  static async creditAffiliateOrder(orderId) {
    try {
      const order = await AffiliateOrder.findByPk(orderId);

      if (!order) {
        return {
          success: false,
          error: 'Order not found',
        };
      }

      if (order.walletCreditStatus === 'credited') {
        return {
          success: false,
          error: 'Order already credited to wallet',
        };
      }

      const creator = await Creator.findByPk(order.creatorId);
      if (!creator) {
        return {
          success: false,
          error: 'Creator not found',
        };
      }

      // Update creator earnings
      const newBalance = parseFloat(creator.totalEarnings || 0) + parseFloat(order.commissionAmount);
      await creator.update({
        totalEarnings: newBalance,
      });

      // Record transaction
      const transaction = await WalletTransaction.create({
        creatorId: order.creatorId,
        type: 'credit',
        amount: order.commissionAmount,
        source: 'affiliate',
        sourceId: orderId,
        description: `Commission from order ${order.externalOrderId} - ${order.productName}`,
        balanceAfter: newBalance,
        status: 'completed',
      });

      // Update order credit status
      await order.update({
        walletCreditStatus: 'credited',
        creditedAt: new Date(),
      });

      return {
        success: true,
        data: {
          transaction,
          newBalance,
          message: `✅ ₹${parseFloat(order.commissionAmount).toFixed(2)} credited to wallet`,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get wallet balance for creator
   */
  static async getBalance(creatorId) {
    try {
      const creator = await Creator.findByPk(creatorId);

      if (!creator) {
        return {
          success: false,
          error: 'Creator not found',
        };
      }

      return {
        success: true,
        data: {
          balance: creator.totalEarnings || 0,
          creatorId,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get wallet transaction history
   */
  static async getTransactionHistory(creatorId, limit = 50, offset = 0) {
    try {
      const transactions = await WalletTransaction.findAll({
        where: { creatorId },
        order: [['createdAt', 'DESC']],
        limit,
        offset,
      });

      const total = await WalletTransaction.count({
        where: { creatorId },
      });

      return {
        success: true,
        data: {
          transactions,
          total,
          limit,
          offset,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Debit wallet for withdrawal
   */
  static async debitForWithdrawal(withdrawalId, creatorId, amount) {
    try {
      const creator = await Creator.findByPk(creatorId);

      if (!creator) {
        return {
          success: false,
          error: 'Creator not found',
        };
      }

      const currentBalance = parseFloat(creator.totalEarnings || 0);

      if (currentBalance < amount) {
        return {
          success: false,
          error: 'Insufficient wallet balance',
        };
      }

      // Debit wallet
      const newBalance = currentBalance - amount;
      await creator.update({
        totalEarnings: newBalance,
      });

      // Record transaction
      const transaction = await WalletTransaction.create({
        creatorId,
        type: 'debit',
        amount,
        source: 'withdrawal',
        sourceId: withdrawalId,
        description: `Withdrawal request ${withdrawalId.substring(0, 8)}...`,
        balanceAfter: newBalance,
        status: 'completed',
      });

      return {
        success: true,
        data: {
          transaction,
          newBalance,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Batch credit multiple orders (for periodic processing)
   */
  static async processPendingOrders() {
    try {
      // Find all orders with pending wallet credit
      const pendingOrders = await AffiliateOrder.findAll({
        where: {
          walletCreditStatus: 'pending',
          status: 'completed',
        },
      });

      if (pendingOrders.length === 0) {
        return {
          success: true,
          data: {
            processed: 0,
            message: 'No pending orders to process',
          },
        };
      }

      let processed = 0;
      let failed = 0;
      const results = [];

      for (const order of pendingOrders) {
        const result = await this.creditAffiliateOrder(order.id);
        if (result.success) {
          processed++;
          results.push({
            orderId: order.id,
            status: 'success',
            amount: order.commissionAmount,
          });
        } else {
          failed++;
          results.push({
            orderId: order.id,
            status: 'failed',
            error: result.error,
          });
        }
      }

      return {
        success: true,
        data: {
          processed,
          failed,
          results,
          message: `${processed} orders processed, ${failed} failed`,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = WalletService;
