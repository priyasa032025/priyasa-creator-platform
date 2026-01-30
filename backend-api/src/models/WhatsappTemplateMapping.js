const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

/**
 * WhatsApp Template Parameter Mapping Model
 * Allows admins to configure which customer/order/product fields map to template parameters
 * 
 * Example:
 * {
 *   templateName: "order_shipped",
 *   paramName: "customer_name",
 *   sourceType: "customer", // "customer", "order", "product", "custom"
 *   sourceField: "first_name", // Customer field, Order field, etc.
 *   defaultValue: "Valued Customer",
 *   transformFunction: null, // Optional: "toUpperCase", "formatDate", etc.
 *   required: true,
 *   order: 1
 * }
 */
const WhatsappTemplateMapping = sequelize.define('whatsapp_template_mapping', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  templateName: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'WhatsApp template name (e.g., "order_shipped", "otp_verification")',
    index: true,
  },

  paramName: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Parameter placeholder name in template (e.g., "customer_name", "order_id")',
  },

  sourceType: {
    type: DataTypes.ENUM('customer', 'order', 'product', 'custom', 'creator', 'system'),
    allowNull: false,
    defaultValue: 'custom',
    comment: 'Source of the parameter value',
  },

  sourceField: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Field name in source (e.g., "first_name" from customer, "order_id" from order)',
  },

  defaultValue: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Default value if source field is null',
  },

  transformFunction: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Optional transformation: "toUpperCase", "toLowerCase", "formatDate", "formatCurrency", "formatPhone"',
  },

  required: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Is this parameter required? If required and missing, error is thrown',
  },

  paramOrder: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    comment: 'Order of parameter in template (1, 2, 3, etc.)',
  },

  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Admin notes about this parameter mapping',
  },

  exampleValue: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Example value for admin reference',
  },

  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Is this mapping active?',
  },

  createdBy: {
    type: DataTypes.UUID,
    allowNull: true,
    comment: 'Admin user who created this mapping',
  },

  updatedBy: {
    type: DataTypes.UUID,
    allowNull: true,
    comment: 'Admin user who last updated this mapping',
  },

  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },

  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'whatsapp_template_mappings',
  timestamps: true,
  indexes: [
    { fields: ['templateName'] },
    { fields: ['templateName', 'paramName'], unique: true },
    { fields: ['sourceType'] },
    { fields: ['isActive'] },
  ],
});

module.exports = WhatsappTemplateMapping;
