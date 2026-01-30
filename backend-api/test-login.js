const axios = require('axios');

async function testLogin() {
  try {
    console.log('🧪 Testing admin login endpoint...');
    const response = await axios.post('http://localhost:5000/api/admin/login', {
      email: 'support@priyasa.com'
    });
    
    console.log('✅ Login response:', response.data);
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
  process.exit(0);
}

async function testOTPLogin() {
  try {
    console.log('🚀 Testing OTP Login Endpoint\n');
    console.log('='.repeat(50));
    
    const apiUrl = 'http://localhost:5000/api/creator/login';
    const payload = {
      email: 'test@priyasa.com'
    };
    
    console.log(`📤 POST ${apiUrl}`);
    console.log(`📦 Body: ${JSON.stringify(payload, null, 2)}\n`);
    
    const response = await axios.post(apiUrl, payload, {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });
    
    console.log('✅ SUCCESS!\n');
    console.log(`Status: ${response.status}`);
    console.log(`Response:\n${JSON.stringify(response.data, null, 2)}`);
    
    if (response.data.creatorId) {
      console.log(`\n🎯 Creator ID: ${response.data.creatorId}`);
      console.log('💌 OTP should have been sent to email');
    }
    
  } catch (error) {
    console.error('❌ ERROR:\n');
    
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error(`Message: ${JSON.stringify(error.response.data, null, 2)}`);
    } else if (error.request) {
      console.error('No response from server');
      console.error('This likely means the backend is not running or not accepting connections');
      console.error(`Error: ${error.message}`);
    } else {
      console.error(`Error: ${error.message}`);
    }
  }
}

testOTPLogin();
testLogin();
