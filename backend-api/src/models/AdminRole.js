const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const AdminRole = sequelize.define('AdminRole', {
  id: {
    type: DataTypes.CHAR(36),
    primaryKey: true,
    defaultValue: () => require('uuid').v4(),
  },
  name: {
    type: DataTypes.ENUM(
      'super_admin',
      'operations_admin',
      'marketing_admin',
      'support_admin',
      'analytics_readonly'
    ),
    unique: true,
    allowNull: false,
    comment: 'Predefined role names'
  },
  displayName: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Human-readable role name (e.g., "Super Admin")'
  },
  description: {
    type: DataTypes.TEXT,
    comment: 'Role description and responsibilities'
  },
  isSystem: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'System roles cannot be deleted'
  },
  priority: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Higher priority roles override lower ones'
  },
}, {
  timestamps: true,
  tableName: 'admin_roles',
});

module.exports = AdminRole;
