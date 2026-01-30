const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const WhatsappMapping = sequelize.define(
  'WhatsappMapping',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    eventType: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Event type from WooCommerce (order_created, order_updated, cart_abandon, new_launch etc.)',
    },
    templateId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    config: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Optional mapping config (param positions, custom text)'
    }
  },
  {
    timestamps: true,
    tableName: 'whatsapp_mappings',
  }
);

module.exports = WhatsappMapping;
