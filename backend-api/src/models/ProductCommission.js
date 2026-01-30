const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const ProductCommission = sequelize.define('ProductCommission', {
  id: {
    type: DataTypes.CHAR(36),
    primaryKey: true,
    defaultValue: () => require('uuid').v4(),
  },
  productId: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'WooCommerce product ID'
  },
  productName: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Product name for reference'
  },
  productCategory: {
    type: DataTypes.STRING,
    comment: 'Product category'
  },
  customRate: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: { min: 0, max: 100 },
    comment: 'Custom commission rate for this product (%)'
  },
  overridesDefault: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether this overrides the creator\'s default commission'
  },
  appliesTo: {
    type: DataTypes.ENUM('all_creators', 'specific_creators'),
    defaultValue: 'all_creators',
    comment: 'Applies to all creators or specific ones'
  },
  creatorIds: {
    type: DataTypes.JSON,
    comment: 'Array of creator IDs if appliesTo = specific_creators'
  },
  startDate: {
    type: DataTypes.DATE,
    defaultValue: () => new Date(),
    comment: 'When this product commission starts'
  },
  endDate: {
    type: DataTypes.DATE,
    comment: 'When this product commission ends (null = no expiry)'
  },
  reason: {
    type: DataTypes.TEXT,
    comment: 'Why this custom rate was set'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Is this commission rule active'
  },
  createdBy: {
    type: DataTypes.CHAR(36),
    comment: 'Admin who created this'
  },
}, {
  timestamps: true,
  tableName: 'product_commissions',
  indexes: [
    { fields: ['productId'] },
    { fields: ['isActive'] },
    { fields: ['startDate', 'endDate'] }
  ]
});

module.exports = ProductCommission;
