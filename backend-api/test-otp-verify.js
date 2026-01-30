const axios = require('axios');

async function testOtpVerification() {
  // First register
  const testData = {
    name: 'Test Creator ' + Date.now(),
    email: 'testcreator' + Date.now() + '@example.com',
    password: 'Test123456',
    phone: '+919876543210',
    niche: 'Tech',
    instagramFollowers: 10000,
    youtubeFollowers: 5000,
  };

  console.log('Step 1: Registering...\n');
  
  try {
    const regResponse = await axios.post('http://localhost:5000/api/creator/register', testData);
    const creatorId = regResponse.data.creatorId;
    
    console.log('✅ Registration successful!');
    console.log('CreatorId:', creatorId);
    console.log('\nNow testing OTP verification...');
    console.log('Using dummy OTP "000000" for testing\n');

    // Try to verify OTP
    const otpResponse = await axios.post('http://localhost:5000/api/creator/verify-otp', {
      creatorId: creatorId,
      otp: '000000'
    });

    console.log('✅ OTP verification response:');
    console.log(JSON.stringify(otpResponse.data, null, 2));

  } catch (error) {
    console.log('❌ ERROR:');
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Message:', error.response.data.message || error.response.data);
      console.log('Full response:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('Error:', error.message);
    }
  }
}

testOtpVerification();
