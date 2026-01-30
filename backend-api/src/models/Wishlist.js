const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

/**
 * Wishlist Model
 * Stores creator wishlists for products they want to promote
 */
const Wishlist = sequelize.define(
  'Wishlist',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    creatorId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'creators',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Wishlist name (e.g., "Beauty Favorites", "Home Essentials")',
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Wishlist description for sharing',
    },
    items: {
      type: DataTypes.JSON,
      defaultValue: [],
      allowNull: false,
      comment: 'Array of product objects',
    },
    isPublic: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Can others view this wishlist',
    },
    status: {
      type: DataTypes.ENUM('active', 'archived', 'draft'),
      defaultValue: 'active',
    },
    views: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Number of times wishlist viewed',
    },
    clicks: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Number of times products clicked from wishlist',
    },
    conversions: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Number of purchases from wishlist',
    },
    revenue: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: 'Total revenue from wishlist',
    },
    metadata: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Additional metadata (tags, categories, etc)',
    },
  },
  {
    timestamps: true,
    tableName: 'wishlists',
  }
);

module.exports = Wishlist;
