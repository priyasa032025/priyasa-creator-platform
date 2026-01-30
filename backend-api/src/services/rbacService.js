const AdminRole = require('../models/AdminRole');
const AdminPermission = require('../models/AdminPermission');
const AdminRolePermission = require('../models/AdminRolePermission');
const Admin = require('../models/Admin');

class RBACService {
  /**
   * Get all permissions for an admin
   */
  static async getAdminPermissions(adminId) {
    try {
      const admin = await Admin.findByPk(adminId, {
        include: [{ association: 'role', include: [{ association: 'permissions' }] }]
      });

      if (!admin || !admin.role) return [];

      return admin.role.permissions.map(p => p.name);
    } catch (error) {
      console.error('Error getting admin permissions:', error);
      return [];
    }
  }

  /**
   * Check if admin has specific permission
   */
  static async hasPermission(adminId, requiredPermission) {
    const permissions = await this.getAdminPermissions(adminId);
    return permissions.includes(requiredPermission);
  }

  /**
   * Check if admin has ANY of the permissions
   */
  static async hasAnyPermission(adminId, requiredPermissions) {
    const permissions = await this.getAdminPermissions(adminId);
    return requiredPermissions.some(perm => permissions.includes(perm));
  }

  /**
   * Check if admin has ALL of the permissions
   */
  static async hasAllPermissions(adminId, requiredPermissions) {
    const permissions = await this.getAdminPermissions(adminId);
    return requiredPermissions.every(perm => permissions.includes(perm));
  }

  /**
   * Get admin role
   */
  static async getAdminRole(adminId) {
    try {
      const admin = await Admin.findByPk(adminId, {
        include: [{ association: 'role' }]
      });
      return admin?.role;
    } catch (error) {
      console.error('Error getting admin role:', error);
      return null;
    }
  }

  /**
   * Get all roles
   */
  static async getAllRoles() {
    try {
      return await AdminRole.findAll({
        include: [{ association: 'permissions' }],
        order: [['priority', 'DESC']]
      });
    } catch (error) {
      console.error('Error getting roles:', error);
      return [];
    }
  }

  /**
   * Get permissions by category
   */
  static async getPermissionsByCategory(category) {
    try {
      return await AdminPermission.findAll({
        where: { category }
      });
    } catch (error) {
      console.error('Error getting permissions:', error);
      return [];
    }
  }

  /**
   * Assign role to admin
   */
  static async assignRoleToAdmin(adminId, roleId) {
    try {
      const admin = await Admin.findByPk(adminId);
      if (!admin) throw new Error('Admin not found');

      const role = await AdminRole.findByPk(roleId);
      if (!role) throw new Error('Role not found');

      await admin.setRole(role);
      return true;
    } catch (error) {
      console.error('Error assigning role:', error);
      throw error;
    }
  }
}

module.exports = RBACService;
