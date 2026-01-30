const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const AdminPermission = sequelize.define('AdminPermission', {
  id: {
    type: DataTypes.CHAR(36),
    primaryKey: true,
    defaultValue: () => require('uuid').v4(),
  },
  name: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false,
    comment: 'Machine-readable permission name (e.g., creator:approve)',
  },
  displayName: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Human-readable permission name'
  },
  description: {
    type: DataTypes.TEXT,
    comment: 'What this permission allows'
  },
  category: {
    type: DataTypes.ENUM(
      'creator_management',
      'commission_control',
      'whatsapp_control',
      'campaign_management',
      'financial',
      'settings',
      'analytics',
      'audit'
    ),
    allowNull: false,
    comment: 'Permission category for grouping in UI'
  },
  action: {
    type: DataTypes.ENUM(
      'create',
      'read',
      'update',
      'delete',
      'approve',
      'reject',
      'suspend',
      'view_analytics',
      'manage_settings'
    ),
    allowNull: false,
    comment: 'Type of action allowed'
  },
  resource: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Resource being acted upon (creator, commission, template, etc.)'
  },
  isSystem: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'System permissions are predefined'
  },
}, {
  timestamps: true,
  tableName: 'admin_permissions',
});

module.exports = AdminPermission;
