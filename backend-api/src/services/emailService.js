const nodemailer = require('nodemailer');
const axios = require('axios');

class EmailService {
  constructor() {
    // Configure with domain SMTP or Gmail
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT || 587;
    const smtpSecure = process.env.SMTP_SECURE === 'true';
    
    if (smtpHost) {
      // Use custom SMTP for domain email
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: parseInt(smtpPort),
        secure: smtpSecure,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD,
        },
      });
    } else {
      // Fallback to Gmail
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER || 'your-email@gmail.com',
          pass: process.env.EMAIL_PASSWORD || 'your-app-password',
        },
      });
    }

    // Meta WhatsApp Cloud API configuration
    this.whatsappConfig = {
      accessToken: process.env.META_WHATSAPP_TOKEN || '',
      phoneNumberId: process.env.META_PHONE_NUMBER_ID || '',
      baseUrl: 'https://graph.facebook.com/v21.0',
    };
  }

  /**
   * Send OTP via Email
   * @param {string} email - Recipient email
   * @param {string} otp - OTP code (6 digits)
   * @param {string} userType - 'admin' or 'creator'
   * @returns {Promise}
   */
  async sendOTPEmail(email, otp, userType = 'creator') {
    try {
      const subject =
        userType === 'admin'
          ? '🔐 Priyasa Admin - OTP Verification'
          : '🔐 Priyasa - Your OTP Code';

      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
              .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
              .otp-box { background: white; border: 2px solid #667eea; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0; }
              .otp-code { font-size: 36px; font-weight: bold; color: #667eea; letter-spacing: 5px; }
              .timer { color: #999; font-size: 14px; margin-top: 10px; }
              .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🔐 Priyasa Verification</h1>
              </div>
              <div class="content">
                <p>Hello,</p>
                <p>Your One-Time Password (OTP) for ${userType === 'admin' ? 'Admin' : 'Priyasa Affiliate'} verification:</p>
                <div class="otp-box">
                  <div class="otp-code">${otp}</div>
                  <div class="timer">⏱️ Valid for 10 minutes</div>
                </div>
                <p style="color: #999; font-size: 14px;">
                  If you didn't request this OTP, please ignore this email. Never share your OTP with anyone.
                </p>
              </div>
              <div class="footer">
                <p>© 2026 Priyasa Affiliate Program. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `;

      const mailOptions = {
        from: process.env.EMAIL_USER || 'noreply@priyasa.com',
        to: email,
        subject: subject,
        html: htmlContent,
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Email OTP sent to ${email}`);
      return { success: true, message: 'Email sent successfully' };
    } catch (error) {
      console.error('❌ Email service error:', error.message);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  /**
   * Send Approval Notification
   * @param {string} email - Recipient email
   * @param {string} creatorName - Creator name
   * @param {string} status - 'approved' or 'rejected'
   * @param {string} reason - Rejection reason (if applicable)
   * @returns {Promise}
   */
  async sendApprovalNotification(email, creatorName, status, reason = '') {
    try {
      const subject =
        status === 'approved'
          ? '🎉 Congratulations! Your Creator Account is Approved'
          : '⚠️ Creator Account Review Update';

      let htmlContent;

      if (status === 'approved') {
        htmlContent = `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
                .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
                .success-box { background: #e8f5e9; border-left: 4px solid #4caf50; padding: 15px; border-radius: 4px; margin: 20px 0; }
                .button { background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin-top: 20px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>🎉 Approval Confirmed!</h1>
                </div>
                <div class="content">
                  <p>Hello ${creatorName},</p>
                  <div class="success-box">
                    <p><strong>Your creator account has been approved! 🎊</strong></p>
                    <p>You can now start earning with Priyasa.</p>
                  </div>
                  <p>Next steps:</p>
                  <ul>
                    <li>Log in to your dashboard</li>
                    <li>Share your unique referral link</li>
                    <li>Start earning commissions</li>
                  </ul>
                  <a href="${process.env.CREATOR_APP_URL}/creator/dashboard" class="button">Go to Dashboard</a>
                </div>
              </div>
            </body>
          </html>
        `;
      } else {
        htmlContent = `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
                .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
                .info-box { background: #fff3e0; border-left: 4px solid #ff9800; padding: 15px; border-radius: 4px; margin: 20px 0; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>Application Update</h1>
                </div>
                <div class="content">
                  <p>Hello ${creatorName},</p>
                  <div class="info-box">
                    <p><strong>Your application is under review.</strong></p>
                    <p>Reason: ${reason || 'We are reviewing your application. Please check back later.'}</p>
                  </div>
                  <p>If you have any questions, please contact our support team.</p>
                </div>
              </div>
            </body>
          </html>
        `;
      }

      const mailOptions = {
        from: process.env.EMAIL_USER || 'noreply@priyasa.com',
        to: email,
        subject: subject,
        html: htmlContent,
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Approval notification sent to ${email}`);
      return { success: true, message: 'Email sent successfully' };
    } catch (error) {
      console.error('❌ Email service error:', error.message);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  /**
   * Send Withdrawal Confirmation
   * @param {string} email - Recipient email
   * @param {string} creatorName - Creator name
   * @param {number} amount - Withdrawal amount
   * @param {string} status - 'pending' or 'completed'
   * @returns {Promise}
   */
  async sendWithdrawalNotification(email, creatorName, amount, status) {
    try {
      const subject =
        status === 'completed'
          ? `✅ Withdrawal of ₹${amount} Completed`
          : `⏳ Withdrawal Request of ₹${amount} Received`;

      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
              .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
              .amount-box { background: white; border: 2px solid #667eea; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0; }
              .amount { font-size: 32px; font-weight: bold; color: #667eea; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>${status === 'completed' ? '✅ Withdrawal Completed' : '⏳ Withdrawal Pending'}</h1>
              </div>
              <div class="content">
                <p>Hello ${creatorName},</p>
                <p>Your withdrawal request has been ${status === 'completed' ? 'processed and transferred to your account' : 'received and is being processed'}.</p>
                <div class="amount-box">
                  <div class="amount">₹${amount.toFixed(2)}</div>
                  <p style="margin: 0; color: #999;">${status === 'completed' ? 'Transferred to your bank account' : 'Processing'}</p>
                </div>
                <p style="color: #999; font-size: 14px;">
                  Withdrawals typically take 2-5 business days to reach your account.
                </p>
              </div>
            </div>
          </body>
        </html>
      `;

      const mailOptions = {
        from: process.env.EMAIL_USER || 'noreply@priyasa.com',
        to: email,
        subject: subject,
        html: htmlContent,
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Withdrawal notification sent to ${email}`);
      return { success: true, message: 'Email sent successfully' };
    } catch (error) {
      console.error('❌ Email service error:', error.message);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  /**
  /**
   * Send OTP via Meta WhatsApp Cloud API using Template (Backup channel)
   * @param {string} phone - Phone number with country code (+91XXXXXXXXXX)
   * @param {string} otp - OTP code (6 digits)
   * @param {string} userType - 'admin' or 'creator'
   * @returns {Promise}
   */
  async sendWhatsAppOTP(phone, otp, userType = 'creator') {
    try {
      // Only send if Meta credentials are configured
      if (!this.whatsappConfig.accessToken || !this.whatsappConfig.phoneNumberId) {
        console.log('⚠️ Meta WhatsApp credentials not configured, skipping backup OTP');
        return { success: false, message: 'WhatsApp backup not configured' };
      }

      // Normalize phone number (remove + if present, ensure country code is included)
      const cleanPhone = phone.replace(/\D/g, '');
      const normalizedPhone = cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone;
      
      const templateName = process.env.WHATSAPP_OTP_TEMPLATE || 'otp_verification';

      // Use correct template format with only body parameters
      const response = await axios.post(
        `${this.whatsappConfig.baseUrl}/${this.whatsappConfig.phoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          to: normalizedPhone,
          type: 'template',
          template: {
            name: templateName,
            language: {
              code: 'en_US',
            },
            components: [
              {
                type: 'body',
                parameters: [
                  {
                    type: 'text',
                    text: otp,
                  },
                  {
                    type: 'text',
                    text: '10',  // OTP validity in minutes
                  },
                ],
              },
            ],
          },
        },
        {
          headers: {
            Authorization: `Bearer ${this.whatsappConfig.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      console.log(`✅ WhatsApp OTP sent to ${phone}`);
      return { success: true, message: 'WhatsApp OTP sent successfully', messageId: response.data.messages[0].id };
    } catch (error) {
      console.error('⚠️ WhatsApp OTP send failed:', error.response?.data || error.message);
      // Don't throw error for backup channel - email was primary
      return { success: false, message: `WhatsApp backup failed: ${error.message}` };
    }
  }

  /**
   * Send OTP via Both Email (Primary) and WhatsApp (Backup)
   * @param {string} email - Recipient email
   * @param {string} phone - Recipient phone with country code
   * @param {string} otp - OTP code (6 digits)
   * @param {string} userType - 'admin' or 'creator'
   * @returns {Promise}
   */
  async sendOTPDualChannel(email, phone, otp, userType = 'creator') {
    try {
      // Primary: Email
      const emailResult = await this.sendOTPEmail(email, otp, userType);

      // Secondary: WhatsApp (send but don't fail if it errors)
      let whatsappResult = { success: false };
      try {
        whatsappResult = await this.sendWhatsAppOTP(phone, otp, userType);
      } catch (error) {
        console.log('ℹ️ WhatsApp backup notification failed, but email was sent');
      }

      return {
        success: true,
        message: 'OTP sent via email (primary) and WhatsApp (backup)',
        channels: {
          email: emailResult.success,
          whatsapp: whatsappResult.success,
        },
      };
    } catch (error) {
      console.error('❌ Dual channel OTP failed:', error.message);
      throw new Error(`Failed to send OTP: ${error.message}`);
    }
  }

  /**
   * Send Application Confirmation Email
   * @param {string} email - Recipient email
   * @param {string} creatorName - Creator's full name
   * @returns {Promise}
   */
  async sendApplicationConfirmation(email, creatorName) {
    try {
      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #ec4899 0%, #f97316 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
              .header h1 { margin: 0; font-size: 24px; }
              .content { padding: 30px; background: #f9fafb; }
              .status-box { background: white; border-left: 4px solid #3b82f6; padding: 20px; margin: 20px 0; border-radius: 4px; }
              .next-steps { background: white; padding: 20px; margin: 20px 0; border-radius: 4px; }
              .next-steps ol { padding-left: 20px; }
              .next-steps li { margin: 10px 0; line-height: 1.6; }
              .button { display: inline-block; background: linear-gradient(135deg, #ec4899 0%, #f97316 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; margin: 20px 0; }
              .footer { background: #f3f4f6; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>Application Received! 🎉</h1>
                <p>Welcome to Priyasa Creators</p>
              </div>
              
              <div class="content">
                <p>Hi <strong>${creatorName}</strong>,</p>
                
                <p>Thank you for submitting your creator application! We're thrilled to have you joining our community.</p>
                
                <div class="status-box">
                  <h3>Application Status</h3>
                  <p><strong>Status:</strong> Under Review ⏳</p>
                  <p><strong>Estimated Review Time:</strong> 24-48 hours</p>
                  <p>We'll carefully review your application and notify you via email once a decision is made.</p>
                </div>
                
                <div class="next-steps">
                  <h3>What Happens Next?</h3>
                  <ol>
                    <li><strong>Review Phase:</strong> Our team will verify your details and social presence</li>
                    <li><strong>Decision:</strong> We'll send you a notification with the result</li>
                    <li><strong>Dashboard Access:</strong> Once approved, you can start creating affiliate content</li>
                  </ol>
                </div>
                
                <div style="background: #eff6ff; border: 1px solid #bfdbfe; padding: 15px; border-radius: 4px; margin: 20px 0;">
                  <strong>💡 Pro Tip:</strong> In the meantime, prepare high-quality content ideas and familiarize yourself with trending products on Priyasa!
                </div>
                
                <p style="color: #6b7280; font-size: 14px;">
                  <strong>Need Help?</strong> If you have any questions, reach out to us at creators@priyasa.com or reply to this email.
                </p>
              </div>
              
              <div class="footer">
                <p>&copy; 2024 Priyasa. All rights reserved.</p>
                <p>Priyasa Creators Program - Affiliate Marketing Platform</p>
              </div>
            </div>
          </body>
        </html>
      `;

      const result = await this.transporter.sendMail({
        from: process.env.EMAIL_FROM || 'creators@priyasa.com',
        to: email,
        subject: 'Application Received - Priyasa Creators',
        html,
      });

      return {
        success: true,
        messageId: result.messageId,
      };
    } catch (error) {
      console.error('❌ Failed to send application confirmation:', error.message);
      throw new Error(`Failed to send confirmation email: ${error.message}`);
    }
  }
}

module.exports = new EmailService();
