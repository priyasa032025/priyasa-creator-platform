const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const AffiliateLink = sequelize.define(
  'AffiliateLink',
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
    productId: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    productName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    customName: {
      type: DataTypes.STRING,
    },
    productImage: {
      type: DataTypes.STRING,
    },
    productUrl: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    affiliateUrl: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    affiliateCode: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false,
    },
    productSource: {
      type: DataTypes.ENUM('search', 'paste_url', 'my_orders', 'my_wishlist'),
      allowNull: false,
    },
    commission: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    clicks: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    conversions: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive'),
      defaultValue: 'active',
    },
    expiresAt: {
      type: DataTypes.DATE,
    },
  },
  {
    timestamps: true,
    tableName: 'affiliate_links',
  }
);

module.exports = AffiliateLink;
