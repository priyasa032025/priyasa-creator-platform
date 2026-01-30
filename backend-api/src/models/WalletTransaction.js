const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const WalletTransaction = sequelize.define(
  'WalletTransaction',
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
    type: {
      type: DataTypes.ENUM('credit', 'debit'),
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    source: {
      type: DataTypes.ENUM('affiliate', 'referral', 'withdrawal', 'refund', 'adjustment'),
      allowNull: false,
    },
    sourceId: {
      type: DataTypes.STRING,
      comment: 'Reference to affiliate order, withdrawal, etc.',
    },
    description: {
      type: DataTypes.STRING,
    },
    balanceAfter: {
      type: DataTypes.DECIMAL(15, 2),
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'failed'),
      defaultValue: 'completed',
    },
  },
  {
    timestamps: true,
    tableName: 'wallet_transactions',
  }
);

module.exports = WalletTransaction;
