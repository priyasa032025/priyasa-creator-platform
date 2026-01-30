const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const AuditLog = sequelize.define('AuditLog', {
  id: {
    type: DataTypes.CHAR(36),
    primaryKey: true,
    defaultValue: () => require('uuid').v4(),
  },
  adminId: {
    type: DataTypes.CHAR(36),
    allowNull: true,
    comment: 'Admin who performed the action (null for system actions)',
  },
  action: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Action performed (e.g., creator_approved, commission_updated)',
  },
  category: {
    type: DataTypes.ENUM(
      'creator_management',
      'commission_control',
      'whatsapp_control',
      'campaign_management',
      'financial',
      'settings',
      'admin_management'
    ),
    allowNull: false,
    comment: 'Category of action'
  },
  resource: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Type of resource affected (creator, commission, template, etc.)'
  },
  resourceId: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'ID of the specific resource'
  },
  changes: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: 'Before/after values of changed fields'
  },
  reason: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Reason for the action (e.g., rejection reason, suspension reason)'
  },
  ipAddress: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'IP address of the admin'
  },
  userAgent: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Browser/device info'
  },
  status: {
    type: DataTypes.ENUM('success', 'failure', 'pending'),
    defaultValue: 'success',
    comment: 'Whether action succeeded'
  },
  errorMessage: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Error message if action failed'
  },
}, {
  timestamps: true,
  tableName: 'audit_logs',
  indexes: [
    { fields: ['adminId'] },
    { fields: ['createdAt'] },
    { fields: ['resourceId'] },
    { fields: ['category'] }
  ]
});

module.exports = AuditLog;
