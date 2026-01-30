const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const AdminRolePermission = sequelize.define('AdminRolePermission', {
  id: {
    type: DataTypes.CHAR(36),
    primaryKey: true,
    defaultValue: () => require('uuid').v4(),
  },
  roleId: {
    type: DataTypes.CHAR(36),
    allowNull: false,
    references: {
      model: 'admin_roles',
      key: 'id',
    },
    onDelete: 'CASCADE',
  },
  permissionId: {
    type: DataTypes.CHAR(36),
    allowNull: false,
    references: {
      model: 'admin_permissions',
      key: 'id',
    },
    onDelete: 'CASCADE',
  },
}, {
  timestamps: true,
  tableName: 'admin_role_permissions',
  indexes: [
    {
      unique: true,
      fields: ['roleId', 'permissionId'],
      name: 'unique_role_permission'
    }
  ]
});

module.exports = AdminRolePermission;
