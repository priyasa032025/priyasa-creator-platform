const AuditLog = require('../models/AuditLog');

class AuditService {
  /**
   * Log an admin action
   */
  static async logAction(logData) {
    try {
      const {
        adminId,
        action,
        category,
        resource,
        resourceId,
        changes,
        reason,
        ipAddress,
        userAgent,
        status = 'success',
        errorMessage = null
      } = logData;

      return await AuditLog.create({
        adminId,
        action,
        category,
        resource,
        resourceId,
        changes: changes ? JSON.stringify(changes) : null,
        reason,
        ipAddress,
        userAgent,
        status,
        errorMessage
      });
    } catch (error) {
      console.error('Error logging action:', error);
    }
  }

  /**
   * Get audit logs with filters
   */
  static async getLogs(filters = {}) {
    try {
      const {
        adminId,
        action,
        category,
        resource,
        resourceId,
        startDate,
        endDate,
        limit = 50,
        offset = 0
      } = filters;

      const where = {};
      if (adminId) where.adminId = adminId;
      if (action) where.action = action;
      if (category) where.category = category;
      if (resource) where.resource = resource;
      if (resourceId) where.resourceId = resourceId;
      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt[Op.gte] = startDate;
        if (endDate) where.createdAt[Op.lte] = endDate;
      }

      return await AuditLog.findAndCountAll({
        where,
        limit,
        offset,
        order: [['createdAt', 'DESC']]
      });
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      return { rows: [], count: 0 };
    }
  }

  /**
   * Log creator approval
   */
  static async logCreatorApproval(adminId, creatorId, ipAddress, userAgent) {
    return this.logAction({
      adminId,
      action: 'creator_approved',
      category: 'creator_management',
      resource: 'creator',
      resourceId: creatorId,
      ipAddress,
      userAgent
    });
  }

  /**
   * Log creator rejection
   */
  static async logCreatorRejection(adminId, creatorId, reason, ipAddress, userAgent) {
    return this.logAction({
      adminId,
      action: 'creator_rejected',
      category: 'creator_management',
      resource: 'creator',
      resourceId: creatorId,
      reason,
      ipAddress,
      userAgent
    });
  }

  /**
   * Log creator suspension
   */
  static async logCreatorSuspension(adminId, creatorId, reason, ipAddress, userAgent) {
    return this.logAction({
      adminId,
      action: 'creator_suspended',
      category: 'creator_management',
      resource: 'creator',
      resourceId: creatorId,
      reason,
      ipAddress,
      userAgent
    });
  }

  /**
   * Log commission change
   */
  static async logCommissionChange(adminId, creatorId, oldRate, newRate, ipAddress, userAgent) {
    return this.logAction({
      adminId,
      action: 'commission_updated',
      category: 'commission_control',
      resource: 'commission',
      resourceId: creatorId,
      changes: { oldRate, newRate },
      ipAddress,
      userAgent
    });
  }

  /**
   * Log earnings adjustment
   */
  static async logEarningsAdjustment(adminId, creatorId, amount, reason, ipAddress, userAgent) {
    return this.logAction({
      adminId,
      action: 'earnings_adjusted',
      category: 'financial',
      resource: 'earnings',
      resourceId: creatorId,
      changes: { adjustmentAmount: amount },
      reason,
      ipAddress,
      userAgent
    });
  }

  /**
   * Get action log summary
   */
  static async getActionSummary(startDate, endDate) {
    try {
      const { Op } = require('sequelize');
      const logs = await AuditLog.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        },
        attributes: ['action', [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count']],
        group: ['action']
      });

      return logs.reduce((acc, log) => {
        acc[log.action] = log.get('count');
        return acc;
      }, {});
    } catch (error) {
      console.error('Error getting action summary:', error);
      return {};
    }
  }
}

module.exports = AuditService;
