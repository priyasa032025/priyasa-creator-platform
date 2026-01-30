#!/usr/bin/env node
/**
 * OTP Login Diagnostic Script
 * Tests each component of the OTP delivery system
 */

require('dotenv').config();
const nodemailer = require('nodemailer');
const axios = require('axios');
const { sequelize } = require('./src/config/db');

async function runDiagnostics() {
  console.log('\n📊 PRIYASA OTP LOGIN DIAGNOSTICS\n');
  console.log('='.repeat(60));
  
  let passed = 0;
  let failed = 0;

  // Test 1: Environment Variables
  console.log('\n✅ Test 1: Environment Variables');
  try {
    const required = ['EMAIL_USER', 'EMAIL_PASSWORD', 'SMTP_HOST', 'DB_HOST'];
    let allSet = true;
    for (const var_name of required) {
      const value = process.env[var_name];
      if (!value) {
        console.log(`   ❌ ${var_name}: NOT SET`);
        allSet = false;
      } else {
        const masked = var_name.includes('PASSWORD') ? '***' : value;
        console.log(`   ✅ ${var_name}: ${masked}`);
      }
    }
    if (allSet) passed++; else failed++;
  } catch (e) {
    console.log(`   ❌ Error: ${e.message}`);
    failed++;
  }

  // Test 2: Database Connection
  console.log('\n✅ Test 2: Database Connection');
  try {
    await sequelize.authenticate();
    console.log('   ✅ MySQL connected');
    passed++;
  } catch (error) {
    console.log(`   ❌ MySQL error: ${error.message}`);
    failed++;
  }

  // Test 3: SMTP Configuration
  console.log('\n✅ Test 3: SMTP Configuration');
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '465'),
      secure: process.env.SMTP_SECURE === 'true' || true,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
    await transporter.verify();
    console.log('   ✅ SMTP connection verified');
    passed++;
  } catch (error) {
    console.log(`   ❌ SMTP error: ${error.message}`);
    failed++;
  }

  // Test 4: Test Creator Exists
  console.log('\n✅ Test 4: Test Creator Account');
  try {
    const Creator = require('./src/models/Creator');
    const creator = await Creator.findOne({ where: { email: 'test@priyasa.com' } });
    if (creator) {
      console.log(`   ✅ Test creator found: ${creator.email}`);
      console.log(`      ID: ${creator.id}`);
      console.log(`      Phone: ${creator.phone}`);
      passed++;
    } else {
      console.log('   ❌ Test creator not found');
      console.log('      Run: node seed-test-creator.js');
      failed++;
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
    failed++;
  }

  // Test 5: Backend Server
  console.log('\n✅ Test 5: Backend Server Health');
  try {
    const response = await axios.get('http://localhost:5000/health', { timeout: 5000 });
    console.log('   ✅ Backend server responding');
    passed++;
  } catch (error) {
    console.log(`   ❌ Backend not responding: ${error.message}`);
    console.log('      Run: npm start (in backend-api directory)');
    failed++;
  }

  // Test 6: OTP Login Endpoint
  console.log('\n✅ Test 6: OTP Login Endpoint');
  try {
    const response = await axios.post('http://localhost:5000/api/creator/login', {
      email: 'test@priyasa.com'
    }, { timeout: 10000 });
    
    if (response.status === 200 && response.data.creatorId) {
      console.log('   ✅ Login endpoint working');
      console.log(`      Status: ${response.status}`);
      console.log(`      Creator ID: ${response.data.creatorId}`);
      console.log(`      Message: ${response.data.message}`);
      passed++;
    } else {
      console.log(`   ❌ Unexpected response: ${JSON.stringify(response.data)}`);
      failed++;
    }
  } catch (error) {
    if (error.response) {
      console.log(`   ❌ API Error (${error.response.status}): ${error.response.data?.message || error.message}`);
    } else {
      console.log(`   ❌ Connection Error: ${error.message}`);
    }
    failed++;
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log(`\n📈 RESULTS: ${passed} passed, ${failed} failed\n`);

  if (failed === 0) {
    console.log('✅ All tests passed! OTP login should be working.\n');
  } else {
    console.log('❌ Some tests failed. Check the errors above.\n');
  }

  await sequelize.close();
  process.exit(failed === 0 ? 0 : 1);
}

runDiagnostics().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
