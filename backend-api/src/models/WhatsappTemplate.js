const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const WhatsappTemplate = sequelize.define(
  'WhatsappTemplate',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Friendly name for this mapping',
    },
    eventType: {
      type: DataTypes.ENUM('order_status', 'sale_alert', 'offer', 'cart_abandon', 'manual'),
      allowNull: false,
    },
    templateName: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'WhatsApp Cloud template name (as configured in Meta)'
    },
    language: {
      type: DataTypes.STRING,
      defaultValue: 'en_US',
    },
    defaultParams: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Default template parameters (array of strings)'
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    timestamps: true,
    tableName: 'whatsapp_templates',
  }
);

module.exports = WhatsappTemplate;
