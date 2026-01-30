const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Withdrawal = sequelize.define(
  'Withdrawal',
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
    amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'failed'),
      defaultValue: 'pending',
    },
    transactionId: {
      type: DataTypes.STRING,
    },
    completedAt: {
      type: DataTypes.DATE,
    },
  },
  {
    timestamps: true,
    tableName: 'withdrawals',
  }
);


module.exports = Withdrawal;
