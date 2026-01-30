const WhatsappTemplateMapping = require('../models/WhatsappTemplateMapping');
const axios = require('axios');

class TemplateParameterService {
  /**
   * Get all mappings for a template
   */
  static async getTemplateMappings(templateName) {
    try {
      const mappings = await WhatsappTemplateMapping.findAll({
        where: { templateName, isActive: true },
        order: [['paramOrder', 'ASC']],
      });
      return mappings;
    } catch (error) {
      console.error('Error fetching template mappings:', error);
      throw error;
    }
  }

  /**
   * Resolve parameter values from customer/order/product data
   * Returns object: { param1: value1, param2: value2 }
   */
  static async resolveParameters(templateName, data) {
    try {
      const mappings = await this.getTemplateMappings(templateName);
      const resolvedParams = {};
      const errors = [];

      for (const mapping of mappings) {
        let value = null;

        // Get value from source
        if (mapping.sourceType === 'customer' && data.customer) {
          value = this.getNestedValue(data.customer, mapping.sourceField);
        } else if (mapping.sourceType === 'order' && data.order) {
          value = this.getNestedValue(data.order, mapping.sourceField);
        } else if (mapping.sourceType === 'product' && data.product) {
          value = this.getNestedValue(data.product, mapping.sourceField);
        } else if (mapping.sourceType === 'creator' && data.creator) {
          value = this.getNestedValue(data.creator, mapping.sourceField);
        } else if (mapping.sourceType === 'custom' && data.custom) {
          value = this.getNestedValue(data.custom, mapping.sourceField);
        } else if (mapping.sourceType === 'system') {
          value = this.getSystemValue(mapping.sourceField, data);
        }

        // Use default if no value found
        if (!value && mapping.defaultValue) {
          value = mapping.defaultValue;
        }

        // Check if required
        if (mapping.required && !value) {
          errors.push(
            `Required parameter '${mapping.paramName}' not found for template '${templateName}'`
          );
          continue;
        }

        // Apply transformation
        if (value && mapping.transformFunction) {
          value = this.applyTransformation(value, mapping.transformFunction, mapping);
        }

        if (value) {
          resolvedParams[mapping.paramName] = value;
        }
      }

      if (errors.length > 0) {
        throw new Error(`Parameter resolution errors: ${errors.join(', ')}`);
      }

      return resolvedParams;
    } catch (error) {
      console.error('Error resolving parameters:', error);
      throw error;
    }
  }

  /**
   * Get nested value from object (supports dot notation: "customer.first_name")
   */
  static getNestedValue(obj, path) {
    if (!obj || !path) return null;

    return path.split('.').reduce((current, prop) => {
      return current ? current[prop] : null;
    }, obj);
  }

  /**
   * Get system values (current time, date, etc.)
   */
  static getSystemValue(field, data) {
    const now = new Date();

    const systemValues = {
      current_date: now.toLocaleDateString('en-IN'),
      current_time: now.toLocaleTimeString('en-IN'),
      current_datetime: now.toLocaleString('en-IN'),
      year: now.getFullYear().toString(),
      month: String(now.getMonth() + 1).padStart(2, '0'),
      day: String(now.getDate()).padStart(2, '0'),
    };

    return systemValues[field] || null;
  }

  /**
   * Apply transformation functions to values
   */
  static applyTransformation(value, transformFunction, mapping) {
    if (!value) return value;

    const str = String(value);

    switch (transformFunction) {
      case 'toUpperCase':
        return str.toUpperCase();

      case 'toLowerCase':
        return str.toLowerCase();

      case 'capitalize':
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();

      case 'formatDate':
        // Assume value is a Date or date string
        try {
          const date = new Date(value);
          return date.toLocaleDateString('en-IN');
        } catch (e) {
          return value;
        }

      case 'formatCurrency':
        // Format as currency (INR)
        try {
          const num = parseFloat(str.replace(/[^\d.-]/g, ''));
          return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
          }).format(num);
        } catch (e) {
          return value;
        }

      case 'formatPhone':
        // Format phone number
        const phone = str.replace(/\D/g, '');
        if (phone.length >= 10) {
          return `+91${phone.slice(-10)}`;
        }
        return value;

      case 'formatPercentage':
        try {
          const num = parseFloat(str.replace(/[^\d.-]/g, ''));
          return `${num.toFixed(2)}%`;
        } catch (e) {
          return value;
        }

      case 'truncate50':
        return str.length > 50 ? str.substring(0, 47) + '...' : str;

      case 'truncate100':
        return str.length > 100 ? str.substring(0, 97) + '...' : str;

      case 'removeSpecialChars':
        return str.replace(/[^a-zA-Z0-9\s]/g, '');

      case 'slugify':
        return str
          .toLowerCase()
          .trim()
          .replace(/[^\w\s-]/g, '')
          .replace(/[\s_]+/g, '-')
          .replace(/^-+|-+$/g, '');

      case 'validateImageUrl':
        // Validate and return image URL (used for header images)
        if (typeof str === 'string' && (str.startsWith('http://') || str.startsWith('https://'))) {
          return str;
        }
        return null; // Invalid image URL

      case 'normalizeImageUrl':
        // Normalize image URL (add protocol if missing)
        if (!str) return null;
        if (str.startsWith('http://') || str.startsWith('https://')) {
          return str;
        }
        // Assume HTTPS if no protocol
        return `https://${str}`;

      default:
        return value;
    }
  }

  /**
   * Create or update a template parameter mapping
   */
  static async upsertMapping(templateName, paramName, mappingData) {
    try {
      const [mapping, created] = await WhatsappTemplateMapping.findOrCreate({
        where: { templateName, paramName },
        defaults: {
          ...mappingData,
          templateName,
          paramName,
        },
      });

      if (!created) {
        // Update existing mapping
        await mapping.update(mappingData);
      }

      return mapping;
    } catch (error) {
      console.error('Error upserting template mapping:', error);
      throw error;
    }
  }

  /**
   * Delete a template parameter mapping
   */
  static async deleteMapping(templateName, paramName) {
    try {
      const mapping = await WhatsappTemplateMapping.findOne({
        where: { templateName, paramName },
      });

      if (!mapping) {
        throw new Error(`Mapping not found for ${templateName}.${paramName}`);
      }

      await mapping.destroy();
      return true;
    } catch (error) {
      console.error('Error deleting template mapping:', error);
      throw error;
    }
  }

  /**
   * Get all templates and their parameter mappings
   */
  static async getAllTemplateMappings() {
    try {
      const mappings = await WhatsappTemplateMapping.findAll({
        where: { isActive: true },
        order: [['templateName', 'ASC'], ['paramOrder', 'ASC']],
      });

      // Group by template name
      const grouped = {};
      mappings.forEach(mapping => {
        if (!grouped[mapping.templateName]) {
          grouped[mapping.templateName] = [];
        }
        grouped[mapping.templateName].push(mapping);
      });

      return grouped;
    } catch (error) {
      console.error('Error fetching all template mappings:', error);
      throw error;
    }
  }

  /**
   * Validate a mapping configuration before saving
   */
  static validateMapping(mappingData) {
    const errors = [];

    if (!mappingData.templateName) {
      errors.push('templateName is required');
    }

    if (!mappingData.paramName) {
      errors.push('paramName is required');
    }

    if (!['customer', 'order', 'product', 'creator', 'custom', 'system'].includes(
      mappingData.sourceType
    )) {
      errors.push('Invalid sourceType');
    }

    // If sourceType is not "system", sourceField is required
    if (mappingData.sourceType !== 'system' && !mappingData.sourceField) {
      errors.push('sourceField is required for non-system sourceType');
    }

    const validTransforms = [
      'toUpperCase',
      'toLowerCase',
      'capitalize',
      'formatDate',
      'formatCurrency',
      'formatPhone',
      'formatPercentage',
      'truncate50',
      'truncate100',
      'removeSpecialChars',
      'slugify',
      'validateImageUrl',
      'normalizeImageUrl',
    ];

    if (
      mappingData.transformFunction &&
      !validTransforms.includes(mappingData.transformFunction)
    ) {
      errors.push(`Invalid transformFunction. Valid options: ${validTransforms.join(', ')}`);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

module.exports = TemplateParameterService;
