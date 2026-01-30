const crypto = require('crypto');
const bcrypt = require('bcryptjs');

class OTPService {
  // Generate a random 6-digit OTP
  static generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // Hash OTP for storage (security best practice)
  static hashOTP(otp) {
    return bcrypt.hashSync(otp, 10);
  }

  // Verify OTP against hashed OTP
  static verifyOTP(otp, hashedOTP) {
    return bcrypt.compareSync(otp, hashedOTP);
  }

  // Get OTP expiry time (5-10 min from now)
  static getOTPExpiry(minutes = 10) {
    return new Date(Date.now() + minutes * 60 * 1000);
  }

  // Check if OTP is expired
  static isOTPExpired(expiryTime) {
    return new Date() > expiryTime;
  }

  // Check max attempts
  static isMaxAttemptsExceeded(attempts, maxAttempts = 5) {
    return attempts >= maxAttempts;
  }
}

module.exports = OTPService;
