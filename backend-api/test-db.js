require('dotenv').config();
const mysql = require('mysql2/promise');

async function testDatabaseConnection() {
  console.log('🔍 Testing MySQL Database Connection\n');
  console.log('=' .repeat(60));

  const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306,
  };

  console.log('\n📋 Connection Details:');
  console.log(`   Host: ${dbConfig.host}`);
  console.log(`   Port: ${dbConfig.port}`);
  console.log(`   User: ${dbConfig.user}`);
  console.log(`   Database: ${dbConfig.database}`);
  console.log(`   Password: ${dbConfig.password ? '****' : 'NOT SET'}\n`);

  try {
    console.log('🔌 Attempting to connect...\n');
    const connection = await mysql.createConnection(dbConfig);
    
    console.log('✅ Connection Successful!\n');

    // Test query
    console.log('🧪 Running test query...\n');
    const [rows] = await connection.execute('SELECT 1 as test');
    console.log('✅ Test query successful!');
    console.log(`   Result: ${rows[0].test}\n`);

    // Check tables
    console.log('📊 Checking database tables...\n');
    const [tables] = await connection.execute(
      'SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?',
      [dbConfig.database]
    );

    if (tables.length === 0) {
      console.log('⚠️  No tables found in database');
      console.log('   → Database exists but is empty');
      console.log('   → Run migrations to create tables\n');
    } else {
      console.log(`✅ Found ${tables.length} tables:`);
      tables.forEach(table => {
        console.log(`   • ${table.TABLE_NAME}`);
      });
      console.log('');
    }

    await connection.end();

    console.log('=' .repeat(60));
    console.log('\n✅ DATABASE CONNECTION WORKING!\n');
    console.log('Summary:');
    console.log('  ✅ Can connect to MySQL server');
    console.log('  ✅ Can access the database');
    console.log('  ✅ Database credentials are correct\n');

  } catch (error) {
    console.log('❌ Connection Failed!\n');
    console.log(`Error: ${error.message}\n`);

    console.log('=' .repeat(60));
    console.log('\n⚠️  TROUBLESHOOTING STEPS:\n');

    if (error.code === 'PROTOCOL_CONNECTION_LOST') {
      console.log('1. ❌ Connection Lost');
      console.log('   → Check if MySQL server is running');
      console.log('   → Verify host: ' + dbConfig.host);
      console.log('   → Verify port: ' + dbConfig.port + '\n');
    }

    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('1. ❌ Access Denied (Wrong credentials)');
      console.log('   → Verify username: ' + dbConfig.user);
      console.log('   → Verify password (check .env file)');
      console.log('   → Reset password on hosting panel\n');
    }

    if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('1. ❌ Database does not exist');
      console.log('   → Create database: ' + dbConfig.database);
      console.log('   → Or update DB_NAME in .env\n');
    }

    console.log('2. Check IP Whitelisting:');
    console.log('   → Log in to hosting control panel');
    console.log('   → Add your IP to MySQL user permissions');
    console.log('   → Current IP: Check your router/public IP\n');

    console.log('3. Verify .env file:');
    console.log('   → Check DB_HOST, DB_USER, DB_PASSWORD');
    console.log('   → Ensure no extra spaces or quotes\n');

    console.log('4. Reset Database User:');
    console.log('   → Use hosting control panel (cPanel, etc)');
    console.log('   → Reset password for ' + dbConfig.user);
    console.log('   → Update .env with new password\n');

    console.log('=' .repeat(60) + '\n');
  }

  process.exit(0);
}

testDatabaseConnection();
