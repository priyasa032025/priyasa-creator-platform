require('dotenv').config();
const { sequelize } = require('./src/config/db');
const AffiliateLink = require('./src/models/AffiliateLink');
const Creator = require('./src/models/Creator');
const AffiliateService = require('./src/services/affiliateService');

async function testAffiliateLink() {
  try {
    // Connect and sync
    await sequelize.authenticate();
    console.log('✅ Database connected');

    // Get first approved creator
    const creator = await Creator.findOne({
      where: { status: 'approved' },
    });

    if (!creator) {
      console.log('❌ No approved creators found');
      return;
    }

    console.log(`✅ Found creator: ${creator.email}`);

    // Create an affiliate link
    const linkResult = await AffiliateService.createAffiliateLink(
      creator.id,
      {
        productId: 'test-123',
        productName: 'Test Product',
        productImage: 'https://via.placeholder.com/200',
        productUrl: 'https://priyasa.com/product/test-123',
        commission: 10,
      },
      'search'
    );

    if (!linkResult.success) {
      console.log('❌ Error creating link:', linkResult.error);
      return;
    }

    console.log('✅ Affiliate link created successfully');
    console.log('Link details:', {
      id: linkResult.data.id,
      affiliateCode: linkResult.data.affiliateCode,
      affiliateUrl: linkResult.data.affiliateUrl,
      productSource: linkResult.data.productSource,
    });

    // Test trackClick
    console.log('\n--- Testing Click Tracking ---');
    const clickResult = await AffiliateService.trackClick(
      linkResult.data.affiliateCode,
      'direct',
      '127.0.0.1',
      'Mozilla/5.0'
    );

    if (clickResult.success) {
      console.log('✅ Click tracked successfully');
      console.log('Redirect to:', clickResult.data.productUrl);
    } else {
      console.log('❌ Click tracking failed:', clickResult.error);
    }

    // List all affiliate links
    console.log('\n--- All Affiliate Links in DB ---');
    const allLinks = await AffiliateLink.findAll();
    allLinks.forEach((link) => {
      console.log(`${link.productName} | Code: ${link.affiliateCode}`);
    });
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

testAffiliateLink();
