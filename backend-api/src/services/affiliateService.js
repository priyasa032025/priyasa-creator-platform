const { v4: uuidv4 } = require('uuid');
const AffiliateLink = require('../models/AffiliateLink');
const AffiliateClick = require('../models/AffiliateClick');
const AffiliateOrder = require('../models/AffiliateOrder');
const Creator = require('../models/Creator');

class AffiliateService {
  /**
   * Generate unique affiliate code
   */
  static generateAffiliateCode() {
    return `PRYA${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }

  /**
   * Create affiliate link from various sources
   */
  static async createAffiliateLink(creatorId, productData, source) {
    try {
      const affiliateCode = this.generateAffiliateCode();
      
      // Create short URL base using priyasa.com domain
      const baseUrl = process.env.PRIYASA_BASE_URL || 'https://priyasa.com';
      const affiliateUrl = `${baseUrl}/ref/${affiliateCode}`;

      // Normalize source to match model ENUM values
      const sourceMap = {
        store: 'search',
        wishlist: 'my_wishlist',
        paste: 'paste_url',
        paste_url: 'paste_url',
        orders: 'my_orders',
        my_orders: 'my_orders',
        my_wishlist: 'my_wishlist',
        search: 'search',
      };

      const normalizedSource = sourceMap[source] || source;

      const affiliateLink = await AffiliateLink.create({
        creatorId,
        productId: productData.productId,
        productName: productData.productName,
        productImage: productData.productImage,
        productUrl: productData.productUrl,
        affiliateUrl,
        affiliateCode,
        productSource: normalizedSource,
        commission: productData.commission || 0,
      });

      return {
        success: true,
        data: affiliateLink,
        message: 'Affiliate link generated successfully',
      };
    } catch (error) {
      console.error('AffiliateService.createAffiliateLink error:', error);
      const err = {
        message: error.message,
      };
      if (error.errors) err.details = error.errors.map((e) => e.message);

      return {
        success: false,
        error: err,
      };
    }
  }

  /**
   * Get all affiliate links for creator
   */
  static async getCreatorAffiliateLinks(creatorId, filters = {}) {
    try {
      const where = { creatorId };

      if (filters.status) where.status = filters.status;
      if (filters.source) where.productSource = filters.source;

      const links = await AffiliateLink.findAll({
        where,
        include: [
          {
            model: AffiliateClick,
            as: 'AffiliateClicks',
            attributes: ['id', 'source', 'createdAt'],
          },
        ],
        order: [['createdAt', 'DESC']],
      });

      return {
        success: true,
        data: links.map((link) => ({
          ...link.toJSON(),
          clickCount: link.AffiliateClicks?.length || 0,
        })),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Track affiliate link click
   */
  static async trackClick(affiliateCode, source = 'direct', ipAddress = '', userAgent = '') {
    try {
      const link = await AffiliateLink.findOne({
        where: { affiliateCode },
      });

      if (!link) {
        return {
          success: false,
          error: 'Affiliate link not found',
        };
      }

      // Record click
      await AffiliateClick.create({
        affiliateLinkId: link.id,
        creatorId: link.creatorId,
        source,
        ipAddress,
        userAgent,
      });

      // Update click count
      await link.increment('clicks');

      return {
        success: true,
        data: {
          productUrl: link.productUrl,
          affiliateCode,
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
   * Get affiliate analytics for creator
   */
  static async getAnalytics(creatorId, dateRange = {}) {
    try {
      const links = await AffiliateLink.findAll({
        where: { creatorId },
        include: [
          {
            model: AffiliateClick,
            as: 'AffiliateClicks',
            attributes: ['id', 'source', 'createdAt'],
          },
        ],
      });

      const orders = await AffiliateOrder.findAll({
        where: {
          creatorId,
          status: 'completed',
        },
      });

      const totalClicks = links.reduce((sum, link) => sum + (link.clicks || 0), 0);
      const totalConversions = orders.length;
      const totalEarnings = orders.reduce((sum, order) => sum + parseFloat(order.commissionAmount || 0), 0);
      const conversionRate = totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(2) : 0;

      return {
        success: true,
        data: {
          totalLinks: links.length,
          totalClicks,
          totalConversions,
          totalEarnings,
          conversionRate: `${conversionRate}%`,
          links: links.map((link) => ({
            id: link.id,
            productName: link.productName,
            productImage: link.productImage,
            clicks: link.clicks || 0,
            conversions: link.conversions || 0,
            commission: link.commission,
            status: link.status,
          })),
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
   * Record affiliate order conversion
   */
  static async recordOrder(orderData) {
    try {
      const affiliateOrder = await AffiliateOrder.create({
        creatorId: orderData.creatorId,
        externalOrderId: orderData.externalOrderId,
        affiliateLinkId: orderData.affiliateLinkId,
        productId: orderData.productId,
        productName: orderData.productName,
        amount: orderData.amount,
        commissionRate: orderData.commissionRate,
        commissionAmount: orderData.commissionAmount,
        status: 'completed',
        orderDate: new Date(),
      });

      // Update link conversion count
      if (orderData.affiliateLinkId) {
        const link = await AffiliateLink.findByPk(orderData.affiliateLinkId);
        if (link) {
          await link.increment('conversions');
        }
      }

      return {
        success: true,
        data: affiliateOrder,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Auto-credit wallet for completed orders
   */
  static async creditWalletForOrder(orderId) {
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
          error: 'Order already credited',
        };
      }

      // Update creator earnings and order status
      const creator = await Creator.findByPk(order.creatorId);
      const newTotalEarnings = parseFloat(creator.totalEarnings || 0) + parseFloat(order.commissionAmount);

      await creator.update({
        totalEarnings: newTotalEarnings,
      });

      await order.update({
        walletCreditStatus: 'credited',
        creditedAt: new Date(),
      });

      return {
        success: true,
        data: {
          message: 'Wallet credited successfully',
          amount: order.commissionAmount,
          newBalance: newTotalEarnings,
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
   * Get link performance details
   */
  static async getLinkDetails(linkId, creatorId) {
    try {
      const link = await AffiliateLink.findOne({
        where: {
          id: linkId,
          creatorId,
        },
        include: [
          {
            model: AffiliateClick,
            as: 'AffiliateClicks',
            attributes: ['source', 'createdAt'],
          },
        ],
      });

      if (!link) {
        return {
          success: false,
          error: 'Link not found',
        };
      }

      const orders = await AffiliateOrder.findAll({
        where: {
          affiliateLinkId: linkId,
          status: 'completed',
        },
      });

      const clicksBySource = {};
      link.AffiliateClicks?.forEach((click) => {
        clicksBySource[click.source] = (clicksBySource[click.source] || 0) + 1;
      });

      return {
        success: true,
        data: {
          ...link.toJSON(),
          clicksBySource,
          totalOrders: orders.length,
          totalEarnings: orders.reduce((sum, order) => sum + parseFloat(order.commissionAmount || 0), 0),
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
   * Deactivate affiliate link
   */
  static async deactivateLink(linkId, creatorId) {
    try {
      const link = await AffiliateLink.findOne({
        where: {
          id: linkId,
          creatorId,
        },
      });

      if (!link) {
        return {
          success: false,
          error: 'Link not found',
        };
      }

      await link.update({
        status: 'inactive',
      });

      return {
        success: true,
        data: link,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = AffiliateService;
