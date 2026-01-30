const Admin = require('../models/Admin');
const Creator = require('../models/Creator');
const OTPService = require('../services/otpService');
const emailService = require('../services/emailService');
const jwt = require('jsonwebtoken');

exports.login = async (req, res) => {
  try {
    const { email, phone } = req.body;

    // Accept either email OR phone
    if (!email && !phone) {
      return res.status(400).json({ message: 'Email or phone number required' });
    }

    // Find admin by email or phone
    let admin;
    if (email) {
      admin = await Admin.findOne({ where: { email: email.toLowerCase() } });
    } else if (phone) {
      admin = await Admin.findOne({ where: { phone: phone.replace(/\D/g, '') } });
    }

    if (!admin) {
      return res.status(401).json({ message: 'Admin not found' });
    }

    // Generate OTP
    const otp = OTPService.generateOTP();
    admin.otp = OTPService.hashOTP(otp);
    admin.otpExpiry = OTPService.getOTPExpiry(10);
    admin.otpAttempts = 0;
    await admin.save();

    // Send OTP via email (primary) + WhatsApp backup (Meta Cloud API)
    const result = await emailService.sendOTPDualChannel(
      admin.email,
      admin.phone,
      otp,
      'admin'
    );

    return res.status(200).json({
      message: '✅ OTP sent to your email (WhatsApp backup available)',
      adminId: admin.id,
      email: admin.email,
    });
  } catch (error) {
    res.status(500).json({ message: 'Login error', error: error.message });
  }
};

exports.verifyOTP = async (req, res) => {
  try {
    const { adminId, otp } = req.body;

    if (!adminId || !otp) {
      return res.status(400).json({ message: 'Admin ID and OTP required' });
    }

    const admin = await Admin.findByPk(adminId);

    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    // Check OTP expiry
    if (OTPService.isOTPExpired(admin.otpExpiry)) {
      return res.status(400).json({ message: 'OTP expired' });
    }

    // Check max attempts
    if (OTPService.isMaxAttemptsExceeded(admin.otpAttempts)) {
      return res.status(400).json({ message: 'Max OTP attempts exceeded' });
    }

    // Verify OTP
    if (!OTPService.verifyOTP(otp, admin.otp)) {
      admin.otpAttempts += 1;
      await admin.save();
      return res.status(401).json({ message: 'Invalid OTP' });
    }

    // OTP verified
    admin.isVerified = true;
    admin.otp = null;
    admin.otpExpiry = null;
    admin.otpAttempts = 0;
    await admin.save();

    // Generate JWT token
    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.status(200).json({
      message: 'Login successful',
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Verification error', error: error.message });
  }
};

exports.getDashboard = async (req, res) => {
  try {
    const totalCreators = await Creator.count();
    const approvedCreators = await Creator.count({ where: { status: 'approved' } });
    const pendingCreators = await Creator.count({ where: { status: 'pending' } });
    const rejectedCreators = await Creator.count({ where: { status: 'rejected' } });

    const earningsData = await Creator.findAll({
      attributes: [
        [require('sequelize').fn('SUM', require('sequelize').col('totalEarnings')), 'total'],
      ],
      raw: true,
    });

    return res.status(200).json({
      stats: {
        totalCreators,
        approvedCreators,
        pendingCreators,
        rejectedCreators,
        totalEarnings: earningsData[0]?.total || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Dashboard error', error: error.message });
  }
};

exports.getCreators = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    let filter = {};
    if (status) filter.status = status;

    const creators = await Creator.findAll({
      where: filter,
      attributes: { exclude: ['password', 'otp'] },
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });

    const total = await Creator.count({ where: filter });

    return res.status(200).json({
      creators,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    res.status(500).json({ message: 'Fetch creators error', error: error.message });
  }
};

exports.getCreatorDetails = async (req, res) => {
  try {
    const { creatorId } = req.params;

    const creator = await Creator.findByPk(creatorId, {
      attributes: { exclude: ['password', 'otp'] },
    });

    if (!creator) {
      return res.status(404).json({ message: 'Creator not found' });
    }

    return res.status(200).json({
      creator,
      data: creator,
    });
  } catch (error) {
    res.status(500).json({ message: 'Fetch creator error', error: error.message });
  }
};

exports.approveCreator = async (req, res) => {
  try {
    const { creatorId } = req.params;

    const creator = await Creator.findByPk(creatorId);

    if (!creator) {
      return res.status(404).json({ message: 'Creator not found' });
    }

    creator.status = 'approved';
    creator.approvedAt = new Date();
    await creator.save();

    // Log audit
    req.auditLog = {
      action: 'creator_approved',
      category: 'creator_management',
      resource: 'creator',
      resourceId: creatorId
    };

    return res.status(200).json({
      message: 'Creator approved',
      creator,
    });
  } catch (error) {
    res.status(500).json({ message: 'Approval error', error: error.message });
  }
};

exports.rejectCreator = async (req, res) => {
  try {
    const { creatorId } = req.params;
    const { reason } = req.body;

    const creator = await Creator.findByPk(creatorId);

    if (!creator) {
      return res.status(404).json({ message: 'Creator not found' });
    }

    creator.status = 'rejected';
    creator.rejectedAt = new Date();
    await creator.save();

    // Log audit
    req.auditLog = {
      action: 'creator_rejected',
      category: 'creator_management',
      resource: 'creator',
      resourceId: creatorId,
      reason
    };

    return res.status(200).json({
      message: 'Creator rejected',
      creator,
    });
  } catch (error) {
    res.status(500).json({ message: 'Rejection error', error: error.message });
  }
};

exports.suspendCreator = async (req, res) => {
  try {
    const { creatorId } = req.params;
    const { reason } = req.body;

    const creator = await Creator.findByPk(creatorId);

    if (!creator) {
      return res.status(404).json({ message: 'Creator not found' });
    }

    creator.status = 'blocked';
    await creator.save();

    // Log audit
    req.auditLog = {
      action: 'creator_suspended',
      category: 'creator_management',
      resource: 'creator',
      resourceId: creatorId,
      reason
    };

    return res.status(200).json({
      message: 'Creator suspended',
      creator,
    });
  } catch (error) {
    res.status(500).json({ message: 'Suspension error', error: error.message });
  }
};

exports.getWithdrawals = async (req, res) => {
  try {
    const Withdrawal = require('../models/Withdrawal');

    const withdrawals = await Withdrawal.findAll({
      include: [
        {
          model: Creator,
          attributes: ['id', 'email', 'name'],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({
      withdrawals,
      total: withdrawals.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Withdrawals error', error: error.message });
  }
};

// ===== RBAC & Permissions =====

exports.getRoles = async (req, res) => {
  try {
    const AdminRole = require('../models/AdminRole');
    const AdminRolePermission = require('../models/AdminRolePermission');
    const AdminPermission = require('../models/AdminPermission');

    const roles = await AdminRole.findAll({
      include: [{
        model: AdminPermission,
        through: { attributes: [] },
        attributes: ['id', 'name', 'displayName', 'category']
      }],
      order: [['priority', 'DESC']]
    });

    return res.status(200).json({ roles });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching roles', error: error.message });
  }
};

exports.getPermissions = async (req, res) => {
  try {
    const AdminPermission = require('../models/AdminPermission');

    const permissions = await AdminPermission.findAll({
      order: [['category', 'ASC'], ['displayName', 'ASC']]
    });

    // Group by category
    const grouped = permissions.reduce((acc, perm) => {
      if (!acc[perm.category]) acc[perm.category] = [];
      acc[perm.category].push(perm);
      return acc;
    }, {});

    return res.status(200).json({ permissions: grouped, total: permissions.length });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching permissions', error: error.message });
  }
};

exports.assignRoleToAdmin = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { roleId } = req.body;

    const admin = await Admin.findByPk(adminId);
    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    const AdminRole = require('../models/AdminRole');
    const role = await AdminRole.findByPk(roleId);
    if (!role) {
      return res.status(404).json({ message: 'Role not found' });
    }

    await admin.setRole(role);

    // Log audit
    req.auditLog = {
      action: 'admin_role_assigned',
      category: 'audit',
      resource: 'admin',
      resourceId: adminId,
      changes: { roleId }
    };

    return res.status(200).json({
      message: 'Role assigned',
      admin: await admin.reload({ include: ['role'] })
    });
  } catch (error) {
    res.status(500).json({ message: 'Error assigning role', error: error.message });
  }
};

// ===== Audit Logs =====

exports.getAuditLogs = async (req, res) => {
  try {
    const AuditLog = require('../models/AuditLog');
    const { adminId, action, category, limit = 50, offset = 0 } = req.query;

    const where = {};
    if (adminId) where.adminId = adminId;
    if (action) where.action = action;
    if (category) where.category = category;

    const { rows, count } = await AuditLog.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });

    return res.status(200).json({
      logs: rows,
      total: count,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching audit logs', error: error.message });
  }
};

// ===== Commission Control =====

exports.getCommissionRules = async (req, res) => {
  try {
    const CommissionRule = require('../models/CommissionRule');

    const rules = await CommissionRule.findAll({
      where: { isActive: true },
      order: [['priority', 'DESC'], ['createdAt', 'DESC']]
    });

    return res.status(200).json({ rules });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching commission rules', error: error.message });
  }
};

exports.createCommissionRule = async (req, res) => {
  try {
    const CommissionRule = require('../models/CommissionRule');
    const { name, ruleType, baseRate, appliesTo, targetIds, conditions, startDate, endDate, priority } = req.body;

    const rule = await CommissionRule.create({
      name,
      ruleType,
      baseRate,
      appliesTo,
      targetIds,
      conditions,
      startDate,
      endDate,
      priority,
      createdBy: req.admin.id
    });

    // Log audit
    req.auditLog = {
      action: 'commission_rule_created',
      category: 'commission_control',
      resource: 'commission_rule',
      resourceId: rule.id,
      changes: { rule: rule.toJSON() }
    };

    return res.status(201).json({ message: 'Commission rule created', rule });
  } catch (error) {
    res.status(500).json({ message: 'Error creating commission rule', error: error.message });
  }
};

exports.updateCommissionRule = async (req, res) => {
  try {
    const CommissionRule = require('../models/CommissionRule');
    const { ruleId } = req.params;
    const updates = req.body;

    const rule = await CommissionRule.findByPk(ruleId);
    if (!rule) {
      return res.status(404).json({ message: 'Rule not found' });
    }

    const oldData = rule.toJSON();
    await rule.update(updates);

    // Log audit
    req.auditLog = {
      action: 'commission_rule_updated',
      category: 'commission_control',
      resource: 'commission_rule',
      resourceId: ruleId,
      changes: { before: oldData, after: rule.toJSON() }
    };

    return res.status(200).json({ message: 'Commission rule updated', rule });
  } catch (error) {
    res.status(500).json({ message: 'Error updating commission rule', error: error.message });
  }
};

exports.deleteCommissionRule = async (req, res) => {
  try {
    const CommissionRule = require('../models/CommissionRule');
    const { ruleId } = req.params;

    const rule = await CommissionRule.findByPk(ruleId);
    if (!rule) {
      return res.status(404).json({ message: 'Rule not found' });
    }

    const ruleData = rule.toJSON();
    await rule.destroy();

    // Log audit
    req.auditLog = {
      action: 'commission_rule_deleted',
      category: 'commission_control',
      resource: 'commission_rule',
      resourceId: ruleId,
      changes: { deletedRule: ruleData }
    };

    return res.status(200).json({ message: 'Commission rule deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting commission rule', error: error.message });
  }
};

// ===== Earnings Control =====

exports.getEarningsLedger = async (req, res) => {
  try {
    const WalletTransaction = require('../models/WalletTransaction');
    const { creatorId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const creator = await Creator.findByPk(creatorId);
    if (!creator) {
      return res.status(404).json({ message: 'Creator not found' });
    }

    const { rows, count } = await WalletTransaction.findAndCountAll({
      where: { creatorId },
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });

    return res.status(200).json({
      ledger: rows,
      creator: { id: creator.id, name: creator.name, email: creator.email, totalEarnings: creator.totalEarnings },
      total: count
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching earnings ledger', error: error.message });
  }
};

exports.adjustEarnings = async (req, res) => {
  try {
    const { creatorId } = req.params;
    const { amount, reason } = req.body;

    const creator = await Creator.findByPk(creatorId);
    if (!creator) {
      return res.status(404).json({ message: 'Creator not found' });
    }

    const oldEarnings = creator.totalEarnings;
    creator.totalEarnings = parseFloat(creator.totalEarnings) + parseFloat(amount);
    await creator.save();

    // Create wallet transaction
    const WalletTransaction = require('../models/WalletTransaction');
    await WalletTransaction.create({
      creatorId,
      type: amount > 0 ? 'credit' : 'debit',
      amount: Math.abs(amount),
      source: 'adjustment',
      description: reason,
      balanceAfter: creator.totalEarnings
    });

    // Log audit
    req.auditLog = {
      action: 'earnings_adjusted',
      category: 'financial',
      resource: 'earnings',
      resourceId: creatorId,
      changes: { before: oldEarnings, after: creator.totalEarnings, amount },
      reason
    };

    return res.status(200).json({
      message: 'Earnings adjusted',
      creator: { id: creator.id, totalEarnings: creator.totalEarnings }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error adjusting earnings', error: error.message });
  }
};

exports.reverseCommission = async (req, res) => {
  try {
    const { creatorId } = req.params;
    const { orderId, commissionAmount, reason } = req.body;

    const creator = await Creator.findByPk(creatorId);
    if (!creator) {
      return res.status(404).json({ message: 'Creator not found' });
    }

    const oldEarnings = creator.totalEarnings;
    creator.totalEarnings = parseFloat(creator.totalEarnings) - parseFloat(commissionAmount);
    await creator.save();

    // Create wallet transaction
    const WalletTransaction = require('../models/WalletTransaction');
    await WalletTransaction.create({
      creatorId,
      type: 'debit',
      amount: commissionAmount,
      source: 'refund',
      sourceId: orderId,
      description: `Commission reversal: ${reason}`,
      balanceAfter: creator.totalEarnings
    });

    // Log audit
    req.auditLog = {
      action: 'commission_reversed',
      category: 'financial',
      resource: 'commission',
      resourceId: creatorId,
      changes: { before: oldEarnings, after: creator.totalEarnings, reversedAmount: commissionAmount },
      reason
    };

    return res.status(200).json({
      message: 'Commission reversed',
      creator: { id: creator.id, totalEarnings: creator.totalEarnings }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error reversing commission', error: error.message });
  }
};
