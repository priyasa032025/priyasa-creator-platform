const AuditService = require('../services/auditService');

/**
 * Middleware to automatically log admin actions
 * Attach metadata using req.auditLog = { action, category, resource, resourceId, ... }
 */
const auditLogger = async (req, res, next) => {
  // Store original response json to intercept
  const originalJson = res.json;

  res.json = function (data) {
    // Log action if metadata is provided
    if (req.auditLog) {
      const logData = {
        adminId: req.admin?.id,
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.get('user-agent'),
        status: res.statusCode < 400 ? 'success' : 'failure',
        ...req.auditLog
      };

      if (res.statusCode >= 400) {
        logData.errorMessage = data?.message || 'Action failed';
      }

      // Log asynchronously (don't block response)
      AuditService.logAction(logData).catch(err => console.error('Audit log error:', err));
    }

    return originalJson.call(this, data);
  };

  next();
};

module.exports = auditLogger;
