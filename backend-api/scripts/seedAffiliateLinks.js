require('dotenv').config({ path: '../.env' });
const { sequelize } = require('../src/config/db');
const Creator = require('../src/models/Creator');
const AffiliateLink = require('../src/models/AffiliateLink');
const AffiliateService = require('../src/services/affiliateService');

async function seedAffiliateLinks() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected\n');

    // Get or create a test creator
    let creator = await Creator.findOne({
      where: { email: 'test.creator@priyasa.com' },
    });

    if (!creator) {
      creator = await Creator.create({
        email: 'test.creator@priyasa.com',
        password: 'hashed_password_123',
        name: 'Test Creator',
        status: 'approved',
        isVerified: true,
        commissionRate: 15,
      });
      console.log('✅ Created test creator:', creator.email);
    } else {
      console.log('✅ Using existing creator:', creator.email);
    }

    // Delete existing test links
    await AffiliateLink.destroy({
      where: { creatorId: creator.id },
    });
    console.log('🔄 Cleared existing test links\n');

    // Create test affiliate links
    const testProducts = [
      {
        productId: 'nykaa-lipstick-001',
        productName: 'Nykaa Beauty Lipstick - Ruby Red',
        productImage: 'https://via.placeholder.com/300?text=Nykaa+Lipstick',
        productUrl: 'https://www.nykaa.com/beauty/lipstick/ruby-red',
      },
      {
        productId: 'meesho-saree-001',
        productName: 'Meesho Cotton Saree - Traditional',
        productImage: 'https://via.placeholder.com/300?text=Meesho+Saree',
        productUrl: 'https://www.meesho.com/sarees/traditional-cotton',
      },
      {
        productId: 'amazon-skincare-001',
        productName: 'Amazon Basics Skincare Set',
        productImage: 'https://via.placeholder.com/300?text=Skincare+Set',
        productUrl: 'https://www.amazon.in/skincare',
      },
    ];

    const createdLinks = [];

    for (const product of testProducts) {
      const linkResult = await AffiliateService.createAffiliateLink(
        creator.id,
        {
          ...product,
          commission: 15,
        },
        'search'
      );

      if (linkResult.success) {
        createdLinks.push(linkResult.data);
        console.log(`✅ Created: ${product.productName}`);
        console.log(`   Code: ${linkResult.data.affiliateCode}`);
        console.log(`   Test URL: http://localhost:5000/ref/${linkResult.data.affiliateCode}\n`);
      } else {
        console.log(`❌ Error creating link for ${product.productName}:`, linkResult.error);
      }
    }

    console.log('\n=== REFERRAL LINKS READY FOR TESTING ===\n');
    console.log('Test these URLs:\n');

    createdLinks.forEach((link, idx) => {
      console.log(`${idx + 1}. ${link.productName}`);
      console.log(`   Short Link: priyasa.com/ref/${link.affiliateCode}`);
      console.log(`   Local Test: http://localhost:5000/ref/${link.affiliateCode}\n`);
    });

    console.log('All links will redirect to their respective product URLs');
    console.log('Clicks are tracked in the AffiliateClick table\n');
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

seedAffiliateLinks();
