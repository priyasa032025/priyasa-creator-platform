require('dotenv').config();
const { Sequelize } = require('sequelize');
const { v4: uuid } = require('uuid');

// Initialize Sequelize with same config as backend
const sequelize = new Sequelize(
  process.env.DB_NAME || 'u340037284_affiliate',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false,
  }
);

// Define Creator model
const Creator = sequelize.define('Creator', {
  id: {
    type: Sequelize.STRING,
    primaryKey: true,
    defaultValue: () => uuid(),
  },
  name: Sequelize.STRING,
  email: {
    type: Sequelize.STRING,
    unique: true,
    allowNull: false,
  },
  phone: Sequelize.STRING,
  niche: Sequelize.STRING,
  status: {
    type: Sequelize.ENUM('pending', 'approved', 'rejected', 'blocked'),
    defaultValue: 'pending',
  },
  instagramFollowers: {
    type: Sequelize.INTEGER,
    defaultValue: 0,
  },
  youtubeFollowers: {
    type: Sequelize.INTEGER,
    defaultValue: 0,
  },
  commissionRate: {
    type: Sequelize.FLOAT,
    defaultValue: 10,
  },
  totalEarnings: {
    type: Sequelize.DECIMAL(15, 2),
    defaultValue: 0,
  },
  bankAccount: Sequelize.JSON,
}, {
  timestamps: true,
  tableName: 'creators',
});

async function seedCreators() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected');

    const testCreators = [
      {
        name: 'Priya Sharma',
        email: 'priya@example.com',
        phone: '9876543210',
        niche: 'Beauty',
        status: 'pending',
        instagramFollowers: 50000,
        youtubeFollowers: 100000,
        commissionRate: 10,
        totalEarnings: 0,
        bankAccount: {
          accountNumber: '1234567890',
          ifscCode: 'HDFC0001234',
          accountHolder: 'Priya Sharma',
          bankName: 'HDFC Bank'
        }
      },
      {
        name: 'Ananya Verma',
        email: 'ananya@example.com',
        phone: '9876543211',
        niche: 'Fashion',
        status: 'approved',
        instagramFollowers: 75000,
        youtubeFollowers: 150000,
        commissionRate: 12,
        totalEarnings: 5000,
        bankAccount: {
          accountNumber: '0987654321',
          ifscCode: 'ICIC0002345',
          accountHolder: 'Ananya Verma',
          bankName: 'ICICI Bank'
        }
      },
      {
        name: 'Meera Patel',
        email: 'meera@example.com',
        phone: '9876543212',
        niche: 'Lifestyle',
        status: 'pending',
        instagramFollowers: 60000,
        youtubeFollowers: 80000,
        commissionRate: 10,
        totalEarnings: 0,
        bankAccount: {
          accountNumber: '5555666677',
          ifscCode: 'AXIS0003456',
          accountHolder: 'Meera Patel',
          bankName: 'Axis Bank'
        }
      }
    ];

    const createdCreators = [];
    for (const creatorData of testCreators) {
      const creator = await Creator.findOrCreate({
        where: { email: creatorData.email },
        defaults: creatorData
      });
      createdCreators.push(creator[0]);
    }

    console.log('\n✅ Test creators seeded successfully!\n');
    createdCreators.forEach(creator => {
      console.log(`   ✓ ${creator.name} (${creator.email})`);
      console.log(`     ID: ${creator.id}`);
      console.log(`     Status: ${creator.status}\n`);
    });

  } catch (error) {
    console.error('❌ Error seeding creators:', error.message);
    process.exit(1);
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

seedCreators();
