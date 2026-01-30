const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const CommissionRule = sequelize.define('CommissionRule', {
  id: {
    type: DataTypes.CHAR(36),
    primaryKey: true,
    defaultValue: () => require('uuid').v4(),
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Rule name (e.g., "Default Commission")',
  },
  description: {
    type: DataTypes.TEXT,
    comment: 'Rule description'
  },
  ruleType: {
    type: DataTypes.ENUM('global', 'product_category', 'creator_specific', 'campaign', 'seasonal'),
    allowNull: false,
    comment: 'Type of commission rule'
  },
  baseRate: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 10,
    validate: { min: 0, max: 100 },
    comment: 'Base commission percentage (0-100)'
  },
  appliesTo: {
    type: DataTypes.ENUM('all_creators', 'specific_creators', 'specific_products', 'specific_campaigns'),
    defaultValue: 'all_creators',
    comment: 'Who this rule applies to'
  },
  targetIds: {
    type: DataTypes.JSON,
    comment: 'Array of creator IDs, product IDs, or campaign IDs this applies to'
  },
  conditions: {
    type: DataTypes.JSON,
    comment: 'JSON object with conditions (min order value, payment method, etc.)'
  },
  startDate: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: () => new Date(),
    comment: 'When rule becomes effective'
  },
  endDate: {
    type: DataTypes.DATE,
    comment: 'When rule expires (null = no expiry)'
  },
  priority: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Higher priority rules override lower ones'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Is this rule currently active'
  },
  createdBy: {
    type: DataTypes.CHAR(36),
    comment: 'Admin who created this rule'
  },
}, {
  timestamps: true,
  tableName: 'commission_rules',
  indexes: [
    { fields: ['ruleType'] },
    { fields: ['isActive'] },
    { fields: ['startDate', 'endDate'] }
  ]
});

module.exports = CommissionRule;
