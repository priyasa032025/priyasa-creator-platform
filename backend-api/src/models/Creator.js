const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/db');

const Creator = sequelize.define(
  'Creator',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      lowercase: true,
      validate: { isEmail: true },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: true, // Optional for OTP-only authentication
    },
    name: {
      type: DataTypes.STRING,
    },
    firstName: {
      type: DataTypes.STRING,
    },
    lastName: {
      type: DataTypes.STRING,
    },
    phone: {
      type: DataTypes.STRING,
    },
    niche: {
      type: DataTypes.STRING,
    },
    bio: {
      type: DataTypes.TEXT,
    },
    socialHandles: {
      type: DataTypes.JSON,
      defaultValue: {
        instagram: null,
        youtube: null,
        tiktok: null,
        website: null,
      },
    },
    instagramFollowers: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    youtubeFollowers: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    bankAccount: {
      type: DataTypes.JSON,
      defaultValue: {
        accountNumber: '',
        ifscCode: '',
        accountHolder: '',
        bankName: '',
      },
    },
    status: {
      type: DataTypes.ENUM('VISITOR', 'APPLIED', 'PENDING', 'APPROVED', 'ACTIVE', 'EARNING', 'PAYOUT', 'REJECTED', 'BLOCKED', 'SUSPENDED'),
      defaultValue: 'VISITOR',
    },
    otp: {
      type: DataTypes.STRING,
    },
    otpExpiry: {
      type: DataTypes.DATE,
    },
    otpAttempts: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    commissionRate: {
      type: DataTypes.FLOAT,
      defaultValue: 10,
    },
    totalEarnings: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    appliedAt: {
      type: DataTypes.DATE,
    },
    approvedAt: {
      type: DataTypes.DATE,
    },
    rejectedAt: {
      type: DataTypes.DATE,
    },
  },
  {
    timestamps: true,
    tableName: 'creators',
  }
);

// Hash password before saving
Creator.addHook('beforeCreate', async (creator) => {
  if (creator.password) {
    creator.password = await bcrypt.hash(creator.password, 10);
  }
});

Creator.addHook('beforeUpdate', async (creator) => {
  if (creator.changed('password') && creator.password) {
    creator.password = await bcrypt.hash(creator.password, 10);
  }
});

// Compare password method
Creator.prototype.comparePassword = async function (password) {
  return bcrypt.compare(password, this.password);
};

module.exports = Creator;
