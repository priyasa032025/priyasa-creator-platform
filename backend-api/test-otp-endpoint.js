const https = require('http');

const data = JSON.stringify({
  email: 'test@priyasa.com'
});

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/creator/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = https.request(options, (res) => {
  let responseData = '';
  res.on('data', (chunk) => {
    responseData += chunk;
  });
  res.on('end', () => {
    console.log('\n========== OTP LOGIN RESPONSE ==========');
    console.log(`Status: ${res.statusCode}`);
    console.log('\nResponse Data:');
    console.log(JSON.stringify(JSON.parse(responseData), null, 2));
    process.exit(0);
  });
});

req.on('error', (error) => {
  console.error('❌ Request Error:', error.message);
  console.error('Stack:', error.stack);
  process.exit(1);
});

try {
  console.log('📤 Sending OTP login request to backend...');
  console.log(`   URL: http://localhost:5000/api/creator/login`);
  console.log(`   Body: ${data}\n`);
  req.write(data);
  req.end();
} catch (err) {
  console.error('❌ Write Error:', err.message);
  process.exit(1);
}
