require('dotenv').config();
const nodemailer = require('nodemailer');

async function testEmail() {
  console.log('🧪 Testing Email Service Configuration...\n');

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT || 587;
  const smtpSecure = process.env.SMTP_SECURE === 'true';
  const emailUser = process.env.EMAIL_USER;
  const emailPassword = process.env.EMAIL_PASSWORD;

  console.log('📋 Configuration Details:');
  console.log(`   Host: ${smtpHost}`);
  console.log(`   Port: ${smtpPort}`);
  console.log(`   Secure: ${smtpSecure}`);
  console.log(`   User: ${emailUser}`);
  console.log(`   Password: ${emailPassword ? '****' : 'NOT SET'}\n`);

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: parseInt(smtpPort),
      secure: smtpSecure,
      auth: {
        user: emailUser,
        pass: emailPassword,
      },
    });

    console.log('🔌 Verifying SMTP connection...\n');
    await transporter.verify();
    console.log('✅ SMTP connection successful!\n');

    console.log('📧 Sending test email...\n');
    const info = await transporter.sendMail({
      from: `"Priyasa" <${emailUser}>`,
      to: 'test@priyasa.com',
      subject: 'Test Email - Priyasa OTP Service',
      html: `<h2>Test Email</h2><p>If you received this, SMTP is working correctly!</p><p>Test OTP: 123456</p>`,
    });

    console.log('✅ Email sent successfully!');
    console.log(`   Message ID: ${info.messageId}\n`);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\n⚠️  Troubleshooting:');
    console.error('   1. Check SMTP credentials (user/password)');
    console.error('   2. Verify host is correct: smtp.hostinger.com');
    console.error('   3. Ensure port 465 (SMTP_SECURE=true) is open');
    console.error('   4. Check if app password is required (2FA enabled)');
    console.error('   5. Verify email account is not locked');
  }

  process.exit(0);
}

testEmail();
