require('dotenv').config();
const { sequelize } = require('./src/config/db');
const Admin = require('./src/models/Admin');

async function checkAdmins() {
  try {
    const admins = await Admin.findAll();
    console.log('✅ Total admins in database:', admins.length);
    
    if (admins.length === 0) {
      console.log('⚠️  No admins found. Creating test admin...');
      const newAdmin = await Admin.create({
        email: 'support@priyasa.com',
        password: 'hashedpassword123', // In real app, hash this
        name: 'Support Team',
        phone: '+919876543210',
        isVerified: true
      });
      console.log('✅ Created test admin:', newAdmin.email);
    } else {
      admins.forEach(a => {
        console.log(`  📧 ${a.email} (ID: ${a.id})`);
      });
    }
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkAdmins();
