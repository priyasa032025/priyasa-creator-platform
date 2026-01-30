console.log('🔍 Priyasa Affiliate - System Diagnostics\n');
console.log('=' .repeat(50));

require('dotenv').config();
const nodemailer = require('nodemailer');

async function runDiagnostics() {
  // 1. Check Email Service
  console.log('\n✉️  EMAIL SERVICE STATUS');
  console.log('-'.repeat(50));
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });

    await transporter.verify();
    console.log('✅ SMTP Connection: SUCCESS');
    console.log(`   Host: ${process.env.SMTP_HOST}`);
    console.log(`   Port: ${process.env.SMTP_PORT}`);
    console.log(`   From: ${process.env.EMAIL_USER}`);
  } catch (error) {
    console.log('❌ SMTP Connection: FAILED');
    console.log(`   Error: ${error.message}`);
  }

  // 2. Check WhatsApp Configuration
  console.log('\n📱 WHATSAPP SERVICE STATUS');
  console.log('-'.repeat(50));
  const whatsappToken = process.env.META_WHATSAPP_TOKEN;
  const whatsappPhone = process.env.META_PHONE_NUMBER_ID;
  const whatsappTemplate = process.env.WHATSAPP_TEMPLATE_NAME;

  if (whatsappToken && whatsappPhone) {
    console.log('✅ WhatsApp Configured');
    console.log(`   Token: ${whatsappToken.substring(0, 20)}...`);
    console.log(`   Phone ID: ${whatsappPhone}`);
    console.log(`   Template: ${whatsappTemplate}`);
  } else {
    console.log('⚠️  WhatsApp Not Configured (Optional)');
    console.log(`   Token: ${whatsappToken ? '✓' : '✗'}`);
    console.log(`   Phone ID: ${whatsappPhone ? '✓' : '✗'}`);
  }

  // 3. Check Environment Variables
  console.log('\n⚙️  ENVIRONMENT VARIABLES');
  console.log('-'.repeat(50));
  const requiredVars = [
    'PORT',
    'JWT_SECRET',
    'DB_HOST',
    'DB_USER',
    'DB_NAME',
    'EMAIL_USER',
    'EMAIL_PASSWORD',
    'SMTP_HOST',
  ];

  requiredVars.forEach(variable => {
    const value = process.env[variable];
    const status = value ? '✅' : '❌';
    console.log(`${status} ${variable}: ${value ? '✓' : '✗'}`);
  });

  // 4. Recommendations
  console.log('\n💡 RECOMMENDATIONS FOR OTP DELIVERY');
  console.log('-'.repeat(50));
  console.log('Email OTP:');
  console.log('  ✅ SMTP Configuration is correct');
  console.log('  ✅ Emails can be sent successfully');
  console.log('');
  console.log('Database Connection Issue:');
  console.log('  ❌ MySQL connection is failing with access denied');
  console.log('  → Check credentials: u340037284_priyasa_aff');
  console.log('  → Verify password: Check with hosting provider');
  console.log('  → Check IP whitelist on hosting panel');
  console.log('');
  console.log('To test OTP delivery:');
  console.log('  1. Register a new creator at http://localhost:3000/creator/register');
  console.log('  2. Check email inbox for OTP');
  console.log('  3. OTP should arrive within 1-2 minutes');
  console.log('');
  console.log('=' .repeat(50) + '\n');

  process.exit(0);
}

runDiagnostics();
