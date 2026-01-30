require('dotenv').config();
const { sequelize } = require('./src/config/db');
const AffiliateLink = require('./src/models/AffiliateLink');

async function checkAffiliateLinks() {
  try {
    await sequelize.authenticate();
    console.log('✅ DB connected\n');

    const links = await AffiliateLink.findAll({
      limit: 10,
      order: [['createdAt', 'DESC']],
    });

    if (links.length === 0) {
      console.log('❌ No affiliate links found in database');
      console.log('\nTo test the referral link feature:');
      console.log('1. Visit http://localhost:3000/creator/login');
      console.log('2. Login as a creator');
      console.log('3. Generate a referral link from the dashboard');
      console.log('4. Use the generated affiliate code to test /ref/:code');
    } else {
      console.log(`✅ Found ${links.length} affiliate links:\n`);
      links.forEach((link, i) => {
        console.log(`${i + 1}. Code: ${link.affiliateCode}`);
        console.log(`   Product: ${link.productName}`);
        console.log(`   Source: ${link.productSource}`);
        console.log(`   URL: https://priyasa.com/ref/${link.affiliateCode}`);
        console.log('');
      });
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

checkAffiliateLinks();
