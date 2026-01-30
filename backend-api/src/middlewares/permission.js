const RBACService = require('../services/rbacService');

/**
 * Middleware to check if admin has required permission(s)
 * Usage: app.post('/route', requirePermission('creator:approve'), handler)
 */
const requirePermission = (requiredPermissions) => {
  // Support both single permission string and array of permissions
  const permissions = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];
  
  return async (req, res, next) => {
    try {
      const adminId = req.admin?.id;
      if (!adminId) {
        return res.status(401).json({ message: 'Admin authentication required' });
      }

      // Check if admin has ALL required permissions
      const hasPermission = await RBACService.hasAllPermissions(adminId, permissions);
      
      if (!hasPermission) {
        return res.status(403).json({ 
          message: 'Insufficient permissions',
          requiredPermissions: permissions
        });
      }

      next();
    } catch (error) {
      res.status(500).json({ message: 'Permission check failed', error: error.message });
    }
  };
};

/**
 * Middleware to check if admin has ANY of the required permissions
 */
const requireAnyPermission = (requiredPermissions) => {
  const permissions = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];
  
  return async (req, res, next) => {
    try {
      const adminId = req.admin?.id;
      if (!adminId) {
        return res.status(401).json({ message: 'Admin authentication required' });
      }

      const hasPermission = await RBACService.hasAnyPermission(adminId, permissions);
      
      if (!hasPermission) {
        return res.status(403).json({ 
          message: 'Insufficient permissions',
          requiredPermissions: permissions
        });
      }

      next();
    } catch (error) {
      res.status(500).json({ message: 'Permission check failed', error: error.message });
    }
  };
};

/**
 * Middleware to check if admin has specific role
 */
const requireRole = (requiredRoles) => {
  const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
  
  return async (req, res, next) => {
    try {
      const adminId = req.admin?.id;
      if (!adminId) {
        return res.status(401).json({ message: 'Admin authentication required' });
      }

      const adminRole = await RBACService.getAdminRole(adminId);
      
      if (!adminRole || !roles.includes(adminRole.name)) {
        return res.status(403).json({ 
          message: 'Insufficient role',
          requiredRoles: roles
        });
      }

      next();
    } catch (error) {
      res.status(500).json({ message: 'Role check failed', error: error.message });
    }
  };
};

module.exports = {
  requirePermission,
  requireAnyPermission,
  requireRole
};
