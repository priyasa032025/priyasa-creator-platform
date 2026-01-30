const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const AffiliateOrder = sequelize.define(
  'AffiliateOrder',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    creatorId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    externalOrderId: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    affiliateLinkId: {
      type: DataTypes.UUID,
    },
    productId: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    productName: {
      type: DataTypes.STRING,
    },
    amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    commissionRate: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    commissionAmount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'failed', 'cancelled'),
      defaultValue: 'pending',
    },
    walletCreditStatus: {
      type: DataTypes.ENUM('pending', 'credited', 'failed'),
      defaultValue: 'pending',
    },
    creditedAt: {
      type: DataTypes.DATE,
    },
    completedAt: {
      type: DataTypes.DATE,
    },
    verificationDueDate: {
      type: DataTypes.DATE,
      comment: '7 days after order completion for verification and credit finalization',
    },
    orderDate: {
      type: DataTypes.DATE,
    },
  },
  {
    timestamps: true,
    tableName: 'affiliate_orders',
  }
);

module.exports = AffiliateOrder;
