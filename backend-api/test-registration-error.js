const axios = require('axios');

async function testRegistration() {
  try {
    console.log('🔄 Testing registration endpoint...\n');

    const testData = {
      name: 'Test Creator ' + Date.now(),
      email: 'testcreator' + Date.now() + '@example.com',
      password: 'Test123456',
      phone: '+1234567890',
      niche: 'Tech',
      instagramFollowers: 10000,
      youtubeFollowers: 5000,
    };

    console.log('📤 Sending registration request with data:');
    console.log(JSON.stringify(testData, null, 2));
    console.log('');

    const response = await axios.post('http://localhost:5000/api/creator/register', testData);

    console.log('✅ Registration successful!');
    console.log('Response:');
    console.log(JSON.stringify(response.data, null, 2));

  } catch (error) {
    if (error.response) {
      console.log('❌ Registration error!');
      console.log('Status:', error.response.status);
      console.log('Data:', JSON.stringify(error.response.data, null, 2));
      if (error.response.data.message) {
        console.log('Message:', error.response.data.message);
      }
    } else if (error.message.includes('ECONNREFUSED')) {
      console.log('❌ Backend not running! Cannot connect to http://localhost:5000');
    } else {
      console.log('❌ Error:', error.message);
    }
  }
}

testRegistration();
