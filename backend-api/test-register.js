const axios = require('axios');

async function testRegistration() {
  try {
    console.log('🧪 Testing creator registration endpoint...');
    const response = await axios.post('http://localhost:5000/api/creator/register', {
      name: 'Test Creator',
      email: 'test@example.com',
      password: 'password123',
      phone: '+919876543210',
      niche: 'Fashion',
      instagramFollowers: 10000,
      youtubeFollowers: 5000
    });
    
    console.log('✅ Registration successful:');
    console.log(JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.error('❌ Registration error:');
    console.error('Status:', error.response?.status);
    console.error('Data:', JSON.stringify(error.response?.data, null, 2));
    console.error('Message:', error.message);
  }
  process.exit(0);
}

testRegistration();
