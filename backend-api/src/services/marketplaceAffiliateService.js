const axios = require('axios');
const crypto = require('crypto');

/**
 * WooCommerce Product Service (Priyasa Store)
 * Fetches products from your own WooCommerce store
 * Design inspiration from Nykaa & Meesho
 */

class MarketplaceAffiliateService {
  /**
   * Get WooCommerce products from Priyasa store
   * Can filter by category, price, search query
   */
  static async getWooCommerceProducts(searchQuery = '', filters = {}) {
    try {
      const wcApiUrl = process.env.WOOCOMMERCE_API_URL || 'https://priyasa.com';
      const wcApiKey = process.env.WOOCOMMERCE_API_KEY;
      const wcApiSecret = process.env.WOOCOMMERCE_API_SECRET;

      if (!wcApiKey || !wcApiSecret) {
        console.warn('WooCommerce API credentials not configured');
        return { success: false, error: 'WooCommerce API not configured' };
      }

      // Build search parameters
      const params = {
        per_page: filters.limit || 20,
        page: (filters.offset || 0) / (filters.limit || 20) + 1,
        status: 'publish',
      };

      // Add search query if provided
      if (searchQuery && searchQuery.trim()) {
        params.search = searchQuery;
      }

      // Add category filter if provided
      if (filters.category) {
        params.category = filters.category;
      }

      // Add price range filter if provided
      if (filters.minPrice || filters.maxPrice) {
        // WooCommerce doesn't have direct price filter in REST API
        // Price filtering will be done in post-processing
      }

      // Make API call to WooCommerce REST API
      console.log(`[WooCommerce] Fetching products with params:`, params);
      
      const response = await axios.get(
        `${wcApiUrl}/wp-json/wc/v3/products`,
        {
          params,
          auth: {
            username: wcApiKey,
            password: wcApiSecret,
          },
          timeout: 30000, // Increased from 10s to 30s for slower networks
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'Priyasa-Affiliate/1.0'
          }
        }
      );
      
      console.log(`[WooCommerce] Successfully fetched ${response.data?.length || 0} products`);

      // Process products
      let products = response.data || [];

      // Apply price filters if specified
      if (filters.minPrice || filters.maxPrice) {
        products = products.filter((p) => {
          const price = parseFloat(p.price);
          if (filters.minPrice && price < filters.minPrice) return false;
          if (filters.maxPrice && price > filters.maxPrice) return false;
          return true;
        });
      }

      // Format products
      const formattedProducts = products.map((product) => ({
        id: product.id,
        name: product.name,
        description: product.short_description,
        price: parseFloat(product.price),
        image: product.images?.[0]?.src || '',
        url: product.permalink,
        sku: product.sku,
        category: product.categories?.[0]?.name || 'General',
        rating: product.average_rating,
        reviewCount: product.review_count,
        stock: product.stock_quantity,
      }));

      return {
        success: true,
        data: formattedProducts,
        total: parseInt(response.headers['x-wp-total']) || products.length,
      };
    } catch (error) {
      console.error('[WooCommerce] API Error:', {
        message: error.message,
        code: error.code,
        status: error.response?.status,
        url: error.config?.url,
        timeout: error.code === 'ECONNABORTED',
      });
      
      // Provide more helpful error messages
      let errorMessage = error.message;
      if (error.code === 'ECONNABORTED') {
        errorMessage = 'Request timeout - WooCommerce server took too long to respond. Please try again.';
      } else if (error.code === 'ENOTFOUND') {
        errorMessage = 'Cannot connect to WooCommerce store. Check your API URL and internet connection.';
      } else if (error.response?.status === 401) {
        errorMessage = 'WooCommerce authentication failed. Check API credentials.';
      } else if (error.response?.status === 403) {
        errorMessage = 'Access denied. Your API credentials may not have permission to fetch products.';
      } else if (error.response?.status === 429) {
        errorMessage = 'Too many requests. WooCommerce API rate limit exceeded. Please try again later.';
      }
      
      return {
        success: false,
        error: errorMessage,
        debug: process.env.NODE_ENV === 'development' ? error.message : undefined,
      };
    }
  }

  /**
   * Get featured/bestseller products
   */
  static async getFeaturedProducts(filters = {}) {
    try {
      const wcApiUrl = process.env.WOOCOMMERCE_API_URL || 'https://priyasa.com';
      const wcApiKey = process.env.WOOCOMMERCE_API_KEY;
      const wcApiSecret = process.env.WOOCOMMERCE_API_SECRET;

      const response = await axios.get(
        `${wcApiUrl}/wp-json/wc/v3/products`,
        {
          params: {
            featured: true,
            per_page: filters.limit || 10,
            status: 'publish',
          },
          auth: {
            username: wcApiKey,
            password: wcApiSecret,
          },
          timeout: 10000,
        }
      );

      const products = response.data || [];
      const formattedProducts = products.map((product) => ({
        id: product.id,
        name: product.name,
        price: parseFloat(product.price),
        image: product.images?.[0]?.src || '',
        url: product.permalink,
        sku: product.sku,
        rating: product.average_rating,
      }));

      return {
        success: true,
        data: formattedProducts,
      };
    } catch (error) {
      console.error('Error fetching featured products:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get product by ID
   */
  static async getProductById(productId) {
    try {
      const wcApiUrl = process.env.WOOCOMMERCE_API_URL || 'https://priyasa.com';
      const wcApiKey = process.env.WOOCOMMERCE_API_KEY;
      const wcApiSecret = process.env.WOOCOMMERCE_API_SECRET;

      const response = await axios.get(
        `${wcApiUrl}/wp-json/wc/v3/products/${productId}`,
        {
          auth: {
            username: wcApiKey,
            password: wcApiSecret,
          },
          timeout: 10000,
        }
      );

      const product = response.data;
      return {
        success: true,
        data: {
          id: product.id,
          name: product.name,
          description: product.description,
          price: parseFloat(product.price),
          image: product.images?.[0]?.src || '',
          url: product.permalink,
          sku: product.sku,
          category: product.categories?.[0]?.name || 'General',
          rating: product.average_rating,
          reviewCount: product.review_count,
          stock: product.stock_quantity,
        },
      };
    } catch (error) {
      console.error('Error fetching product:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get products by category
   */
  static async getProductsByCategory(categoryId, filters = {}) {
    try {
      const wcApiUrl = process.env.WOOCOMMERCE_API_URL || 'https://priyasa.com';
      const wcApiKey = process.env.WOOCOMMERCE_API_KEY;
      const wcApiSecret = process.env.WOOCOMMERCE_API_SECRET;

      const response = await axios.get(
        `${wcApiUrl}/wp-json/wc/v3/products`,
        {
          params: {
            category: categoryId,
            per_page: filters.limit || 20,
            page: (filters.offset || 0) / (filters.limit || 20) + 1,
            status: 'publish',
          },
          auth: {
            username: wcApiKey,
            password: wcApiSecret,
          },
          timeout: 10000,
        }
      );

      const products = response.data || [];
      const formattedProducts = products.map((product) => ({
        id: product.id,
        name: product.name,
        price: parseFloat(product.price),
        image: product.images?.[0]?.src || '',
        url: product.permalink,
        rating: product.average_rating,
      }));

      return {
        success: true,
        data: formattedProducts,
        total: parseInt(response.headers['x-wp-total']) || products.length,
      };
    } catch (error) {
      console.error('Error fetching products by category:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get store categories (for categorized browsing)
   */
  static async getCategories() {
    try {
      const wcApiUrl = process.env.WOOCOMMERCE_API_URL || 'https://priyasa.com';
      const wcApiKey = process.env.WOOCOMMERCE_API_KEY;
      const wcApiSecret = process.env.WOOCOMMERCE_API_SECRET;

      const response = await axios.get(
        `${wcApiUrl}/wp-json/wc/v3/products/categories`,
        {
          params: {
            per_page: 100,
            hide_empty: true,
          },
          auth: {
            username: wcApiKey,
            password: wcApiSecret,
          },
          timeout: 10000,
        }
      );

      const categories = response.data || [];
      const formattedCategories = categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        image: cat.image?.src || '',
        productCount: cat.count,
      }));

      return {
        success: true,
        data: formattedCategories,
      };
    } catch (error) {
      console.error('Error fetching categories:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Calculate commission for a product
   * Default: 10% commission on product price
   * Can be customized per category or product
   */
  static async getCommissionInfo(productId, productPrice = 0) {
    try {
      // Get product details
      const productResult = await this.getProductById(productId);

      if (!productResult.success) {
        // Return default commission
        return {
          success: true,
          commission: 10,
          commissionType: 'percentage',
          amount: (productPrice * 10) / 100,
        };
      }

      const product = productResult.data;

      // Commission can be customized per category or product
      let commissionPercentage = 10; // Default

      if (product.category) {
        // Category-specific commissions (can be configured)
        const categoryCommissions = {
          'Beauty': 15,
          'Fashion': 12,
          'Electronics': 8,
          'Home & Garden': 10,
          'Sports': 12,
          'Books': 7,
          'General': 10,
        };

        commissionPercentage = categoryCommissions[product.category] || 10;
      }

      const commissionAmount = (product.price * commissionPercentage) / 100;

      return {
        success: true,
        commission: commissionPercentage,
        commissionType: 'percentage',
        amount: commissionAmount,
        productPrice: product.price,
      };
    } catch (error) {
      console.error('Error calculating commission:', error.message);
      return {
        success: true,
        commission: 10,
        commissionType: 'percentage',
        amount: (productPrice * 10) / 100,
      };
    }
  }
}

module.exports = MarketplaceAffiliateService;
