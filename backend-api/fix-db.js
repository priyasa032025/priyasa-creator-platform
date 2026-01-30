require('dotenv').config();
const { sequelize } = require('./src/config/db');
const mysql = require('mysql2/promise');

async function fixDatabase() {
  try {
    console.log('🔧 Fixing database schema issues...');
    
    // Connect directly to MySQL (not through Sequelize)
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'priyasa_affiliate',
      port: process.env.DB_PORT || 3306,
    });

    console.log('✅ Connected to database');

    // Drop and recreate creators table cleanly
    await connection.query('SET FOREIGN_KEY_CHECKS=0');
    console.log('✅ Disabled foreign key checks');

    try {
      await connection.query('DROP TABLE IF EXISTS creators');
      console.log('✅ Dropped creators table');
    } catch (err) {
      console.log('ℹ️ creators table may not exist yet');
    }

    // Create creators table with correct schema
    const createCreatorsSQL = `
      CREATE TABLE creators (
        id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
        email VARCHAR(255) NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255),
        firstName VARCHAR(255),
        lastName VARCHAR(255),
        phone VARCHAR(255),
        niche VARCHAR(255),
        bio TEXT,
        socialHandles JSON,
        instagramFollowers INT DEFAULT 0,
        youtubeFollowers INT DEFAULT 0,
        bankAccount JSON,
        status ENUM('VISITOR', 'APPLIED', 'PENDING', 'APPROVED', 'ACTIVE', 'EARNING', 'PAYOUT', 'REJECTED', 'BLOCKED', 'SUSPENDED') DEFAULT 'VISITOR',
        otp VARCHAR(255),
        otpExpiry DATETIME,
        otpAttempts INT DEFAULT 0,
        isVerified BOOLEAN DEFAULT 0,
        commissionRate FLOAT DEFAULT 10,
        totalEarnings DECIMAL(15, 2) DEFAULT 0,
        appliedAt DATETIME,
        approvedAt DATETIME,
        rejectedAt DATETIME,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY (email),
        KEY (createdAt)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `;

    await connection.query(createCreatorsSQL);
    console.log('✅ Created creators table');

    // Now let Sequelize sync other tables
    await connection.query('SET FOREIGN_KEY_CHECKS=1');
    console.log('✅ Re-enabled foreign key checks');

    await connection.end();
    console.log('✅ Database fixed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error fixing database:', error.message);
    process.exit(1);
  }
}

fixDatabase();
