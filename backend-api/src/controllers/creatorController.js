const Creator = require('../models/Creator');
const OTPService = require('../services/otpService');
const emailService = require('../services/emailService');
const jwt = require('jsonwebtoken');

/**
 * @route POST /api/creator/register
 * @desc Register new creator via OTP-only (no password)
 * Accepts email OR phone, generates OTP for verification
 */
exports.register = async (req, res) => {
  try {
    const { email, phone, fullName } = req.body;

    // Validation: Accept email OR phone
    if (!email && !phone) {
      return res.status(400).json({
        success: false,
        message: 'Email or phone number is required'
      });
    }

    if (!fullName) {
      return res.status(400).json({
        success: false,
        message: 'Full name is required'
      });
    }

    // Validate email format if provided
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format'
      });
    }

    // Validate phone format if provided (10 digits, starts with 6-9)
    if (phone && !/^[6-9]\d{9}$/.test(phone.replace(/\D/g, ''))) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number (must be 10 digits)'
      });
    }

    // Check if creator already exists (by email or phone)
    let existingCreator = null;
    if (email) {
      existingCreator = await Creator.findOne({ where: { email: email.toLowerCase() } });
    }
    if (!existingCreator && phone) {
      existingCreator = await Creator.findOne({ where: { phone: phone.replace(/\D/g, '') } });
    }

    if (existingCreator) {
      return res.status(400).json({
        success: false,
        message: 'This email or phone is already registered. Please login.'
      });
    }

    // Create new creator (OTP-only, no password)
    const creator = await Creator.create({
      email: email ? email.toLowerCase() : null,
      phone: phone ? phone.replace(/\D/g, '') : null,
      fullName: fullName,
      name: fullName, // alias for compatibility
      isVerified: false, // Not verified until OTP is confirmed
      status: 'pending', // Application pending
    });

    // Generate OTP
    const otp = OTPService.generateOTP();
    creator.otp = OTPService.hashOTP(otp);
    creator.otpExpiry = OTPService.getOTPExpiry(10); // 10 minutes
    creator.otpAttempts = 0;
    await creator.save();

    // Send OTP via chosen channel
    try {
      if (email) {
        // Send via email only
        await emailService.sendOTPEmail(creator.email, otp, 'creator');
      } else if (phone) {
        // Send via WhatsApp
        await emailService.sendWhatsAppOTP(creator.phone, otp, 'creator');
      }
    } catch (otpError) {
      console.error('⚠️  OTP send error:', otpError.message);
      // Still allow user to proceed; they can request resend
    }

    return res.status(201).json({
      success: true,
      message: `✅ Registration started. OTP sent to your ${email ? 'email' : 'phone'}.`,
      creatorId: creator.id,
    });
  } catch (error) {
    console.error('❌ Registration error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Registration failed: ' + error.message,
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, phone } = req.body;

    // Accept either email OR phone (not both required)
    if (!email && !phone) {
      return res.status(400).json({ message: 'Email or phone number required' });
    }

    // Find creator by email or phone
    let creator;
    if (email) {
      creator = await Creator.findOne({ where: { email: email.toLowerCase() } });
    } else if (phone) {
      creator = await Creator.findOne({ where: { phone: phone.replace(/\D/g, '') } });
    }

    if (!creator) {
      return res.status(401).json({ message: 'Creator not found. Please check your email or phone number.' });
    }

    // Generate OTP (no password verification needed)
    const otp = OTPService.generateOTP();
    creator.otp = OTPService.hashOTP(otp);
    creator.otpExpiry = OTPService.getOTPExpiry(10);
    creator.otpAttempts = 0;
    await creator.save();

    // Send OTP via email (primary) + WhatsApp backup (Meta Cloud API)
    try {
      console.log(`📤 Sending OTP to email: ${creator.email}, phone: ${creator.phone}`);
      const result = await emailService.sendOTPDualChannel(
        creator.email,
        creator.phone,
        otp,
        'creator'
      );
      console.log('✅ OTP sent successfully:', result);
    } catch (emailError) {
      console.error('❌ OTP send error (non-blocking):', emailError.message);
      console.error('Stack:', emailError.stack);
    }

    return res.status(200).json({
      message: '✅ OTP sent to your email (WhatsApp backup available)',
      creatorId: creator.id,
      email: creator.email,
    });
  } catch (error) {
    console.error('❌ Login error:', error.message);
    res.status(500).json({ message: 'Login error', error: error.message });
  }
};

exports.verifyOTP = async (req, res) => {
  try {
    const { creatorId, otp } = req.body;

    if (!creatorId || !otp) {
      return res.status(400).json({ success: false, message: 'Creator ID and OTP required' });
    }

    const creator = await Creator.findByPk(creatorId);

    if (!creator) {
      return res.status(404).json({ success: false, message: 'Creator not found' });
    }

    // Check OTP expiry
    if (OTPService.isOTPExpired(creator.otpExpiry)) {
      return res.status(400).json({ success: false, message: 'OTP expired' });
    }

    // Check max attempts
    if (OTPService.isMaxAttemptsExceeded(creator.otpAttempts)) {
      return res.status(400).json({ success: false, message: 'Max OTP attempts exceeded' });
    }

    // Verify OTP
    if (!OTPService.verifyOTP(otp, creator.otp)) {
      creator.otpAttempts += 1;
      await creator.save();
      return res.status(401).json({ success: false, message: 'Invalid OTP' });
    }

    // OTP verified
    creator.isVerified = true;
    creator.otp = null;
    creator.otpExpiry = null;
    creator.otpAttempts = 0;
    await creator.save();

    // Generate JWT token
    const token = jwt.sign(
      { id: creator.id, email: creator.email, role: 'creator', status: creator.status },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      creator: {
        id: creator.id,
        email: creator.email,
        name: creator.name,
        status: creator.status,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Verification error', error: error.message });
  }
};

/**
 * @route POST /api/creator/resend-otp
 * @desc Resend OTP to creator (email or phone)
 */
exports.resendOTP = async (req, res) => {
  try {
    const { creatorId, email, phone } = req.body;

    if (!creatorId || (!email && !phone)) {
      return res.status(400).json({
        success: false,
        message: 'Creator ID and email or phone required'
      });
    }

    const creator = await Creator.findByPk(creatorId);

    if (!creator) {
      return res.status(404).json({
        success: false,
        message: 'Creator not found'
      });
    }

    // Generate new OTP
    const otp = OTPService.generateOTP();
    creator.otp = OTPService.hashOTP(otp);
    creator.otpExpiry = OTPService.getOTPExpiry(10); // 10 minutes
    creator.otpAttempts = 0;
    await creator.save();

    // Send OTP via chosen channel
    try {
      if (email) {
        await emailService.sendOTPEmail(email, otp, 'creator');
      } else if (phone) {
        await emailService.sendWhatsAppOTP(phone, otp, 'creator');
      }
    } catch (otpError) {
      console.error('⚠️  Resend OTP error:', otpError.message);
    }

    return res.status(200).json({
      success: true,
      message: `OTP resent to ${email ? 'email' : 'phone'}`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Resend OTP error: ' + error.message
    });
  }
};

exports.getStatus = async (req, res) => {
  try {
    const creator = await Creator.findByPk(req.creator.id, {
      attributes: ['id', 'email', 'name', 'phone', 'status', 'totalEarnings', 'commissionRate', 'approvedAt', 'rejectedAt'],
    });

    if (!creator) {
      return res.status(404).json({
        success: false,
        message: 'Creator not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: creator,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Status error',
      error: error.message
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, bankAccount } = req.body;

    const creator = await Creator.findByPk(req.creator.id);

    if (!creator) {
      return res.status(404).json({ message: 'Creator not found' });
    }

    creator.name = name || creator.name;
    creator.phone = phone || creator.phone;
    creator.bankAccount = bankAccount || creator.bankAccount;

    await creator.save();

    return res.status(200).json({
      message: 'Profile updated',
      creator,
    });
  } catch (error) {
    res.status(500).json({ message: 'Profile update error', error: error.message });
  }
};

exports.requestWithdrawal = async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Valid amount required' });
    }

    const creator = await Creator.findByPk(req.creator.id);

    if (!creator) {
      return res.status(404).json({ message: 'Creator not found' });
    }

    if (creator.totalEarnings < amount) {
      return res.status(400).json({ message: 'Insufficient balance' });
    }

    const Withdrawal = require('../models/Withdrawal');

    const withdrawal = await Withdrawal.create({
      creatorId: creator.id,
      amount,
      status: 'pending',
    });

    return res.status(200).json({
      message: 'Withdrawal requested',
      withdrawal,
    });
  } catch (error) {
    res.status(500).json({ message: 'Withdrawal error', error: error.message });
  }
};

exports.getWithdrawals = async (req, res) => {
  try {
    const Withdrawal = require('../models/Withdrawal');

    const withdrawals = await Withdrawal.findAll({
      where: { creatorId: req.creator.id },
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({
      withdrawals,
    });
  } catch (error) {
    res.status(500).json({ message: 'Withdrawals error', error: error.message });
  }
};

/**
 * @route POST /api/creator/apply
 * @desc Submit detailed creator application
 * Step 2: Formal application with social handles, category, bio
 */
exports.submitApplication = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, category, bio, socialHandles } = req.body;

    // Validation
    if (!firstName || !lastName || !category || !bio || !socialHandles) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: firstName, lastName, category, bio, socialHandles'
      });
    }

    if (bio.length < 50) {
      return res.status(400).json({
        success: false,
        message: 'Bio must be at least 50 characters'
      });
    }

    const creator = await Creator.findByPk(req.creator.id);

    if (!creator) {
      return res.status(404).json({
        success: false,
        message: 'Creator not found'
      });
    }

    // Update creator with application details
    creator.firstName = firstName;
    creator.lastName = lastName;
    creator.niche = category;
    creator.bio = bio;
    creator.socialHandles = JSON.stringify(socialHandles);
    creator.status = 'APPLIED'; // Update status to APPLIED
    creator.appliedAt = new Date();

    await creator.save();

    // Log audit trail
    try {
      const AuditLog = require('../models/AuditLog');
      await AuditLog.create({
        adminId: null,
        creatorId: creator.id,
        action: 'APPLICATION_SUBMITTED',
        details: `Creator submitted application with category: ${category}`,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
    } catch (auditError) {
      console.error('Audit log error:', auditError.message);
    }

    // Send confirmation email
    try {
      await emailService.sendApplicationConfirmation(
        creator.email,
        `${firstName} ${lastName}`
      );
    } catch (emailError) {
      console.error('⚠️ Email send error (non-blocking):', emailError.message);
    }

    return res.status(200).json({
      success: true,
      message: '✅ Application submitted successfully! Check your email for confirmation.',
      data: {
        creatorId: creator.id,
        status: creator.status,
        appliedAt: creator.appliedAt,
        estimatedReviewTime: '24-48 hours',
      }
    });
  } catch (error) {
    console.error('❌ Application submission error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Application submission error: ' + error.message,
      error: error.message
    });
  }
};
