const axios = require('axios');

async function testRegistration() {
  const testData = {
    name: 'Test Creator ' + Date.now(),
    email: 'testcreator' + Date.now() + '@example.com',
    password: 'Test123456',
    phone: '+919876543210',
    niche: 'Tech',
    instagramFollowers: 10000,
    youtubeFollowers: 5000,
  };

  console.log('Testing registration with data:');
  console.log(JSON.stringify(testData, null, 2));
  console.log('\nSending POST request to http://localhost:5000/api/creator/register\n');

  try {
    const response = await axios.post('http://localhost:5000/api/creator/register', testData);
    console.log('✅ SUCCESS!');
    console.log('Response:', JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.log('❌ ERROR:');
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Data:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('Message:', error.message);
    }
  }
}

testRegistration();
