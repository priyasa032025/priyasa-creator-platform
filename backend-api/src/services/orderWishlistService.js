/**
 * WooCommerce Orders & Wishlist Service
 * Connects to Priyasa WooCommerce store to fetch orders and manage wishlists
 */

const axios = require('axios');
const Wishlist = require('../models/Wishlist');
const Creator = require('../models/Creator');

class OrderWishlistService {
  /**
   * Get WooCommerce API configuration
   */
  static getWooCommerceConfig() {
    return {
      baseUrl: process.env.WOOCOMMERCE_API_URL || 'https://priyasa.com/wp-json/wc/v3',
      key: process.env.WOOCOMMERCE_API_KEY,
      secret: process.env.WOOCOMMERCE_API_SECRET,
    };
  }

  /**
   * Get customer orders from WooCommerce
   * @param {string} customerEmail - Customer email
   * @param {object} filters - Filter options (status, limit, offset)
   */
  static async getCustomerOrders(customerEmail, filters = {}) {
    try {
      const config = this.getWooCommerceConfig();
      
      if (!config.key || !config.secret) {
        return {
          success: false,
          error: 'WooCommerce API not configured',
        };
      }

      const params = {
        customer: customerEmail,
        per_page: filters.limit || 20,
        page: (filters.offset || 0) / (filters.limit || 20) + 1,
        status: filters.status || 'any',
      };

      const response = await axios.get(
        `${config.baseUrl}/orders`,
        {
          params,
          auth: {
            username: config.key,
            password: config.secret,
          },
          timeout: 10000,
        }
      );

      const orders = (response.data || []).map((order) => ({
        id: order.id,
        orderNumber: order.number,
        status: order.status,
        total: parseFloat(order.total),
        date: order.date_created,
        items: order.line_items.map((item) => ({
          id: item.id,
          productId: item.product_id,
          name: item.name,
          quantity: item.quantity,
          price: parseFloat(item.price),
          total: parseFloat(item.total),
          image: item.image?.src,
        })),
        paymentMethod: order.payment_method_title,
        shippingAddress: order.shipping,
      }));

      return {
        success: true,
        data: orders,
        total: response.headers['x-wp-total'] || orders.length,
        pages: response.headers['x-wp-totalpages'] || 1,
      };
    } catch (error) {
      console.error('Error fetching customer orders:', error.message);
      return {
        success: false,
        error: error.message || 'Failed to fetch orders',
      };
    }
  }

  /**
   * Create wishlist for creator
   */
  static async createWishlist(creatorId, name, description = '') {
    try {
      const wishlist = await Wishlist.create({
        creatorId,
        name,
        description,
        status: 'active',
      });

      return {
        success: true,
        data: wishlist,
        message: 'Wishlist created successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Add product to wishlist
   */
  static async addToWishlist(creatorId, wishlistId, productData) {
    try {
      const wishlist = await Wishlist.findOne({
        where: { id: wishlistId, creatorId },
      });

      if (!wishlist) {
        return {
          success: false,
          error: 'Wishlist not found',
        };
      }

      // Add product to wishlist items (JSON field or separate table)
      const items = wishlist.items || [];
      items.push({
        productId: productData.productId,
        productName: productData.productName,
        productImage: productData.productImage,
        productPrice: productData.productPrice,
        productUrl: productData.productUrl,
        addedAt: new Date(),
      });

      await wishlist.update({ items });

      return {
        success: true,
        data: wishlist,
        message: 'Product added to wishlist',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get creator's wishlists
   */
  static async getCreatorWishlists(creatorId) {
    try {
      const wishlists = await Wishlist.findAll({
        where: { creatorId },
        order: [['createdAt', 'DESC']],
      });

      return {
        success: true,
        data: wishlists,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get single wishlist with items
   */
  static async getWishlistDetails(creatorId, wishlistId) {
    try {
      const wishlist = await Wishlist.findOne({
        where: { id: wishlistId, creatorId },
      });

      if (!wishlist) {
        return {
          success: false,
          error: 'Wishlist not found',
        };
      }

      return {
        success: true,
        data: wishlist,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Remove product from wishlist
   */
  static async removeFromWishlist(creatorId, wishlistId, productId) {
    try {
      const wishlist = await Wishlist.findOne({
        where: { id: wishlistId, creatorId },
      });

      if (!wishlist) {
        return {
          success: false,
          error: 'Wishlist not found',
        };
      }

      const items = (wishlist.items || []).filter(
        (item) => item.productId !== productId
      );

      await wishlist.update({ items });

      return {
        success: true,
        data: wishlist,
        message: 'Product removed from wishlist',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Generate referral link for wishlist/product
   * Format: priyasa.com/ref/[code]?wishlist=[id] or priyasa.com/ref/[code]?product=[id]
   */
  static generateReferralLink(affiliateCode, type = 'product', itemId = null) {
    const baseUrl = process.env.PRIYASA_BASE_URL || 'https://priyasa.com';
    let referralLink = `${baseUrl}/ref/${affiliateCode}`;

    if (type === 'wishlist' && itemId) {
      referralLink += `?wishlist=${itemId}`;
    } else if (type === 'product' && itemId) {
      referralLink += `?product=${itemId}`;
    }

    return referralLink;
  }

  /**
   * Get order statistics for creator dashboard
   */
  static async getOrderStatistics(customerEmail) {
    try {
      const ordersResult = await this.getCustomerOrders(customerEmail, {
        limit: 100,
      });

      if (!ordersResult.success) {
        return ordersResult;
      }

      const orders = ordersResult.data || [];

      const stats = {
        totalOrders: orders.length,
        totalSpent: orders.reduce((sum, order) => sum + parseFloat(order.total), 0),
        averageOrderValue:
          orders.length > 0
            ? (orders.reduce((sum, order) => sum + parseFloat(order.total), 0) / orders.length).toFixed(2)
            : 0,
        recentOrders: orders.slice(0, 5),
        ordersByStatus: {},
        topProducts: [],
      };

      // Group by status
      orders.forEach((order) => {
        if (!stats.ordersByStatus[order.status]) {
          stats.ordersByStatus[order.status] = 0;
        }
        stats.ordersByStatus[order.status]++;
      });

      // Get top products
      const productMap = {};
      orders.forEach((order) => {
        order.items.forEach((item) => {
          if (!productMap[item.productId]) {
            productMap[item.productId] = {
              productId: item.productId,
              name: item.name,
              quantity: 0,
              revenue: 0,
              image: item.image,
            };
          }
          productMap[item.productId].quantity += item.quantity;
          productMap[item.productId].revenue += parseFloat(item.total);
        });
      });

      stats.topProducts = Object.values(productMap)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Search products with advanced filters
   */
  static async searchProducts(query, filters = {}) {
    try {
      const config = this.getWooCommerceConfig();

      if (!config.key || !config.secret) {
        return {
          success: false,
          error: 'WooCommerce API not configured',
        };
      }

      const params = {
        search: query,
        per_page: filters.limit || 20,
        page: (filters.offset || 0) / (filters.limit || 20) + 1,
        status: 'publish',
      };

      // Add category filter
      if (filters.category) {
        params.category = filters.category;
      }

      // Add price range
      if (filters.minPrice) {
        params.min_price = filters.minPrice;
      }
      if (filters.maxPrice) {
        params.max_price = filters.maxPrice;
      }

      const response = await axios.get(
        `${config.baseUrl}/products`,
        {
          params,
          auth: {
            username: config.key,
            password: config.secret,
          },
          timeout: 10000,
        }
      );

      const products = (response.data || []).map((product) => ({
        id: product.id,
        name: product.name,
        price: parseFloat(product.price),
        description: product.short_description,
        image: product.images[0]?.src,
        stock: product.stock_quantity,
        rating: product.average_rating,
        reviews: product.review_count,
        categories: product.categories.map((c) => c.name),
      }));

      return {
        success: true,
        data: products,
        total: response.headers['x-wp-total'] || products.length,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = OrderWishlistService;
