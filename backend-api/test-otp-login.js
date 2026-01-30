#!/usr/bin/env node

/**
 * Test script for OTP-only login endpoints
 * Run: node test-otp-login.js
 */

const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

// Test data
const testCreator = {
  email: 'test@example.com',
  phone: '9876543210'
};

const testAdmin = {
  email: 'admin@priyasa.com',
  phone: '9000000000'
};

async function testCreatorLogin() {
  console.log('\n📧 Testing Creator Login with Email...');
  try {
    const response = await axios.post(`${API_URL}/creator/login`, {
      email: testCreator.email
    });
    console.log('✅ Creator Email Login:', response.data);
    return response.data.creatorId;
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    return null;
  }
}

async function testCreatorLoginPhone() {
  console.log('\n📱 Testing Creator Login with Phone...');
  try {
    const response = await axios.post(`${API_URL}/creator/login`, {
      phone: testCreator.phone
    });
    console.log('✅ Creator Phone Login:', response.data);
    return response.data.creatorId;
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    return null;
  }
}

async function testAdminLogin() {
  console.log('\n📧 Testing Admin Login with Email...');
  try {
    const response = await axios.post(`${API_URL}/admin/login`, {
      email: testAdmin.email
    });
    console.log('✅ Admin Email Login:', response.data);
    return response.data.adminId;
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    return null;
  }
}

async function testAdminLoginPhone() {
  console.log('\n📱 Testing Admin Login with Phone...');
  try {
    const response = await axios.post(`${API_URL}/admin/login`, {
      phone: testAdmin.phone
    });
    console.log('✅ Admin Phone Login:', response.data);
    return response.data.adminId;
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    return null;
  }
}

async function testInvalidInput() {
  console.log('\n⚠️ Testing Invalid Input (no email or phone)...');
  try {
    const response = await axios.post(`${API_URL}/creator/login`, {
      invalidField: 'test'
    });
    console.log('Response:', response.data);
  } catch (error) {
    console.log('✅ Expected Error:', error.response?.data?.message);
  }
}

async function runTests() {
  console.log('═══════════════════════════════════════════════════════');
  console.log('  🧪 OTP-ONLY LOGIN ENDPOINT TESTS');
  console.log('═══════════════════════════════════════════════════════');

  // Wait for server to be ready
  console.log('\n⏳ Waiting for server...');
  await new Promise(resolve => setTimeout(resolve, 2000));

  await testCreatorLogin();
  await testCreatorLoginPhone();
  await testAdminLogin();
  await testAdminLoginPhone();
  await testInvalidInput();

  console.log('\n═══════════════════════════════════════════════════════');
  console.log('✅ All tests completed!');
  console.log('═══════════════════════════════════════════════════════\n');

  process.exit(0);
}

runTests().catch(error => {
  console.error('Test failed:', error.message);
  process.exit(1);
});
