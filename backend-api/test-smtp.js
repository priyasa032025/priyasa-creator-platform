require('dotenv').config();
const nodemailer = require('nodemailer');

async function testSMTP() {
  try {
    console.log('🔧 Testing SMTP Configuration...');
    console.log(`📧 Email User: ${process.env.EMAIL_USER}`);
    console.log(`🔌 SMTP Host: ${process.env.SMTP_HOST}`);
    console.log(`🔌 SMTP Port: ${process.env.SMTP_PORT}`);
    console.log(`🔒 SMTP Secure: ${process.env.SMTP_SECURE}`);
    console.log();

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.hostinger.com',
      port: parseInt(process.env.SMTP_PORT || '465'),
      secure: process.env.SMTP_SECURE === 'true' || true,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });

    console.log('✅ Transporter created. Verifying credentials...');
    await transporter.verify();
    console.log('✅ SMTP connection successful!');
    
    console.log('\n📧 Sending test email...');
    const result = await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: 'test@priyasa.com',
      subject: 'Test OTP Email',
      html: `<h1>Test OTP</h1><p>OTP Code: 123456</p>`,
    });

    console.log('✅ Test email sent successfully!');
    console.log(`   Message ID: ${result.messageId}`);
    process.exit(0);
    
  } catch (error) {
    console.error('❌ SMTP Error:', error.message);
    console.error('\nFull Error:');
    console.error(error);
    process.exit(1);
  }
}

testSMTP();
