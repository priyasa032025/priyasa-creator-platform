const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const AffiliateClick = sequelize.define(
  'AffiliateClick',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    affiliateLinkId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    creatorId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    source: {
      type: DataTypes.ENUM('instagram', 'whatsapp', 'direct', 'other'),
      defaultValue: 'direct',
    },
    ipAddress: {
      type: DataTypes.STRING,
    },
    userAgent: {
      type: DataTypes.TEXT,
    },
    timestamp: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    timestamps: true,
    tableName: 'affiliate_clicks',
  }
);

module.exports = AffiliateClick;
