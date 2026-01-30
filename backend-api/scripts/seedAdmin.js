require('dotenv').config();
const { connectDB } = require('../src/config/db');
const Admin = require('../src/models/Admin');

const seedAdmin = async () => {
  const ok = await connectDB();
  if (!ok) {
    console.error('Database connection failed. Exiting.');
    process.exit(1);
  }

  const email = process.env.ADMIN_EMAIL || 'support@priyasa.com';
  const password = process.env.ADMIN_PASSWORD || 'adminpassword123';
  const name = process.env.ADMIN_NAME || 'Priyasa Admin';

  try {
    const existing = await Admin.findOne({ where: { email: email.toLowerCase() } });
    if (existing) {
      existing.password = password;
      existing.name = name;
      existing.isVerified = true;
      await existing.save();
      console.log(`Updated admin: ${email}`);
    } else {
      await Admin.create({ email: email.toLowerCase(), password, name, isVerified: true });
      console.log(`Created admin: ${email}`);
    }
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err.message || err);
    process.exit(1);
  }
};

seedAdmin();
