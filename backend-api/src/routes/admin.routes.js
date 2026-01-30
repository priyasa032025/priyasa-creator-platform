const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const adminAuth = require('../middlewares/adminAuth');
const auditLogger = require('../middlewares/auditLogger');
const { requirePermission, requireAnyPermission, requireRole } = require('../middlewares/permission');

// Public routes
router.post('/login', adminController.login);
router.post('/verify-otp', adminController.verifyOTP);

// Protected routes with RBAC & Audit Logging
router.use(auditLogger); // Log all admin actions

router.get('/dashboard', adminAuth, adminController.getDashboard);

// Creator Management
router.get('/creators', adminAuth, requirePermission('creator:view'), adminController.getCreators);
router.get('/creators/:creatorId', adminAuth, requirePermission('creator:view'), adminController.getCreatorDetails);
router.put('/creators/:creatorId/approve', adminAuth, requirePermission('creator:approve'), adminController.approveCreator);
router.put('/creators/:creatorId/reject', adminAuth, requirePermission('creator:reject'), adminController.rejectCreator);
router.put('/creators/:creatorId/suspend', adminAuth, requirePermission('creator:suspend'), adminController.suspendCreator);

// Earnings & Financial
router.get('/earnings/:creatorId', adminAuth, requirePermission('financial:view'), adminController.getEarningsLedger);
router.post('/earnings/:creatorId/adjust', adminAuth, requirePermission('financial:adjust_earnings'), adminController.adjustEarnings);
router.post('/commission/:creatorId/reverse', adminAuth, requirePermission('financial:reverse_commission'), adminController.reverseCommission);

// Commission Rules
router.get('/commission-rules', adminAuth, requirePermission('commission:view'), adminController.getCommissionRules);
router.post('/commission-rules', adminAuth, requirePermission('commission:create'), adminController.createCommissionRule);
router.put('/commission-rules/:ruleId', adminAuth, requirePermission('commission:edit'), adminController.updateCommissionRule);
router.delete('/commission-rules/:ruleId', adminAuth, requirePermission('commission:delete'), adminController.deleteCommissionRule);

// Withdrawals
router.get('/withdrawals', adminAuth, requirePermission('financial:view'), adminController.getWithdrawals);

// RBAC Management (Super Admin only)
router.get('/roles', adminAuth, requireRole('super_admin'), adminController.getRoles);
router.get('/permissions', adminAuth, requireRole('super_admin'), adminController.getPermissions);
router.post('/admins/:adminId/role', adminAuth, requireRole('super_admin'), adminController.assignRoleToAdmin);

// Audit Logs
router.get('/audit-logs', adminAuth, requirePermission('audit:view'), adminController.getAuditLogs);

module.exports = router;
