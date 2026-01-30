const axios = require('axios');

async function testRegistration() {
  try {
    console.log('Testing registration...');
    const response = await axios.post('http://localhost:5000/api/creator/register', {
      name: 'Test User',
      email: 'testuser@example.com',
      password: 'password123',
      phone: '+919999999999',
      niche: 'Tech',
      instagramFollowers: 1000,
      youtubeFollowers: 500
    });
    console.log('SUCCESS:', response.data);
  } catch (error) {
    console.log('ERROR:', error.response?.data || error.message);
  }
  process.exit(0);
}

testRegistration();
