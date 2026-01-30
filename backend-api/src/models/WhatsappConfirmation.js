const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const WhatsappConfirmation = sequelize.define(
  'WhatsappConfirmation',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    orderId: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    token: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'cancelled', 'expired'),
      defaultValue: 'pending',
    },
    metadata: {
      type: DataTypes.JSON,
      defaultValue: {},
    }
  },
  {
    timestamps: true,
    tableName: 'whatsapp_confirmations',
  }
);

module.exports = WhatsappConfirmation;
