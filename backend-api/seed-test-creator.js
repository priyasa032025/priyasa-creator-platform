require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { v4: uuid } = require('uuid');

async function seedTestCreator() {
  try {
    console.log('🔧 Seeding test creator directly to database...');
    
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'priyasa_affiliate',
      port: process.env.DB_PORT || 3306,
    });

    // Hash the password
    const hashedPassword = await bcrypt.hash('Test@1234', 10);
    const creatorId = uuid();
    const now = new Date();

    const sql = `
      INSERT INTO creators (
        id, email, password, name, firstName, lastName, phone, 
        socialHandles, instagramFollowers, youtubeFollowers, bankAccount, 
        status, otpAttempts, isVerified, commissionRate, totalEarnings, 
        createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      creatorId,
      'test@priyasa.com',
      hashedPassword,
      'Test Creator',
      'Test',
      'Creator',
      '9876543210',
      JSON.stringify({ instagram: null, youtube: null, tiktok: null, website: null }),
      0,
      0,
      JSON.stringify({ accountNumber: '', ifscCode: '', accountHolder: '', bankName: '' }),
      'APPROVED',
      0,
      false,
      10,
      0,
      now,
      now
    ];

    await connection.query(sql, values);

    console.log('✅ Test creator created successfully!');
    console.log(`\n📧 Email: test@priyasa.com`);
    console.log(`📱 Phone: 9876543210`);
    console.log(`🆔 ID: ${creatorId}`);
    console.log('\n🔐 You can now test OTP login at http://localhost:3000/creator/login');
    
    await connection.end();
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding creator:', error.message);
    process.exit(1);
  }
}

seedTestCreator();
