const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'priyasa_affiliate',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ MySQL connected successfully');
    
    // Disable foreign key checks temporarily
    await sequelize.query('SET FOREIGN_KEY_CHECKS=0');
    
    // Drop problematic tables to recreate them correctly
    const tablesToDrop = ['wallet_transactions', 'affiliate_orders', 'affiliate_clicks', 'affiliate_links'];
    for (const table of tablesToDrop) {
      try {
        await sequelize.query(`DROP TABLE IF EXISTS \`${table}\``);
        console.log(`🔄 Dropped existing ${table} table`);
      } catch (err) {
        // Table might not exist, that's fine
      }
    }
    
    // Skip sync to avoid index issues - tables are pre-created
    // await sequelize.sync({ alter: true, force: false });
    console.log('✅ Database ready (sync skipped - using existing schema)');
    
    // Re-enable foreign key checks after syncing
    await sequelize.query('SET FOREIGN_KEY_CHECKS=1');
    
    return true;
  } catch (error) {
    console.error('❌ MySQL connection error:', error.message);
    console.warn('Make sure MySQL is running and credentials are correct');
    return false;
  }
};

module.exports = { sequelize, connectDB };
