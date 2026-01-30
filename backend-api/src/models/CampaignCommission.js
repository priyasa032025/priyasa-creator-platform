const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const CampaignCommission = sequelize.define('CampaignCommission', {
  id: {
    type: DataTypes.CHAR(36),
    primaryKey: true,
    defaultValue: () => require('uuid').v4(),
  },
  campaignId: {
    type: DataTypes.CHAR(36),
    allowNull: false,
    comment: 'Campaign ID'
  },
  campaignName: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Campaign name for reference'
  },
  boostRate: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: { min: 0, max: 100 },
    comment: 'Boosted commission rate (%) - additional % on top of base rate'
  },
  appliesTo: {
    type: DataTypes.ENUM('all_creators', 'specific_creators', 'specific_products'),
    defaultValue: 'all_creators',
    comment: 'Who gets this boost'
  },
  targetIds: {
    type: DataTypes.JSON,
    comment: 'Array of creator IDs or product IDs if appliesTo != all_creators'
  },
  campaignStartDate: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: 'When campaign starts'
  },
  campaignEndDate: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: 'When campaign ends'
  },
  commissionStartDate: {
    type: DataTypes.DATE,
    defaultValue: () => new Date(),
    comment: 'When commission for this campaign applies'
  },
  commissionEndDate: {
    type: DataTypes.DATE,
    comment: 'When commission ends (default = campaign end date)'
  },
  maxBudget: {
    type: DataTypes.DECIMAL(15, 2),
    comment: 'Maximum commission spend for this campaign (optional)'
  },
  spentAmount: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0,
    comment: 'Total commission paid out so far'
  },
  description: {
    type: DataTypes.TEXT,
    comment: 'Campaign description'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Is this boost currently active'
  },
  createdBy: {
    type: DataTypes.CHAR(36),
    comment: 'Admin who created this'
  },
}, {
  timestamps: true,
  tableName: 'campaign_commissions',
  indexes: [
    { fields: ['campaignId'] },
    { fields: ['isActive'] },
    { fields: ['campaignStartDate', 'campaignEndDate'] }
  ]
});

module.exports = CampaignCommission;
