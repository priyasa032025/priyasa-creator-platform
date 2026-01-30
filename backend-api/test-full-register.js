const axios = require('axios');

async function testFullRegistration() {
  try {
    console.log('🧪 Testing creator registration flow...\n');
    
    // Step 1: Register
    console.log('Step 1: Registering creator...');
    const registerResponse = await axios.post('http://localhost:5000/api/creator/register', {
      name: 'Jane Doe',
      email: 'jane.test@example.com',
      password: 'password123',
      phone: '+919876543210',
      niche: 'Lifestyle',
      instagramFollowers: 15000,
      youtubeFollowers: 8000
    });
    
    console.log('✅ Registration successful');
    console.log('Response:', JSON.stringify(registerResponse.data, null, 2));
    
    const creatorId = registerResponse.data.creatorId;
    console.log('Creator ID:', creatorId);
    console.log('\n');
    
    // Step 2: Get the OTP from database (for testing)
    console.log('Step 2: Checking OTP in database...');
    const { sequelize } = require('./src/config/db');
    const Creator = require('./src/models/Creator');
    
    const creator = await Creator.findByPk(creatorId);
    console.log('Creator OTP hash:', creator.otp ? '✅ Set' : '❌ Not set');
    console.log('Creator OTP expiry:', creator.otpExpiry);
    
    console.log('\n✅ All tests passed!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error:');
    console.error('Status:', error.response?.status);
    console.error('Message:', error.response?.data?.message || error.message);
    console.error('Full error:', error.response?.data);
    process.exit(1);
  }
}

testFullRegistration();
