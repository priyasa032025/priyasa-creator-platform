const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/db');

const Admin = sequelize.define(
  'Admin',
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
      validate: { isEmail: true },
    },

    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    name: {
      type: DataTypes.STRING,
    },

    phone: {
      type: DataTypes.STRING,
    },

    role: {
      type: DataTypes.ENUM('admin', 'creator'),
      allowNull: false,
      defaultValue: 'creator',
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
  },
  {
    tableName: 'admins',
    timestamps: true,
  }
);

// Password hashing
Admin.addHook('beforeCreate', async (admin) => {
  admin.password = await bcrypt.hash(admin.password, 10);
});

Admin.addHook('beforeUpdate', async (admin) => {
  if (admin.changed('password')) {
    admin.password = await bcrypt.hash(admin.password, 10);
  }
});

// Compare password
Admin.prototype.comparePassword = async function (password) {
  return bcrypt.compare(password, this.password);
};

module.exports = Admin;
