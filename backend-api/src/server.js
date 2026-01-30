require('dotenv').config();
let app;
try {
  app = require('./app');
  console.log('✅ App initialized successfully');
} catch (err) {
  console.error('❌ Error initializing app:', err.message);
  console.error(err.stack);
  process.exit(1);
}
const { connectDB } = require('./config/db');
const CronJobService = require('./services/cronJobService');
const VerificationCronService = require('./services/verificationCronService');

// Initialize models
require('./models/Admin');
require('./models/Creator');
require('./models/Withdrawal');
require('./models/AffiliateLink');
require('./models/AffiliateClick');
require('./models/AffiliateOrder');
require('./models/WalletTransaction');
require('./models/WhatsappTemplate');
require('./models/WhatsappMapping');
require('./models/WhatsappConfirmation');

// RBAC & Security Models
require('./models/AdminRole');
require('./models/AdminPermission');
require('./models/AdminRolePermission');
require('./models/AuditLog');

// Commission Control Models
require('./models/CommissionRule');
require('./models/ProductCommission');
require('./models/CampaignCommission');

// WhatsApp Template Mapping
require('./models/WhatsappTemplateMapping');
require('./models/Wishlist');

// Connect to database
connectDB().then(success => {
  if (success) {
    console.log('✅ Database connected, starting server...');
    
    const server = app.listen(process.env.PORT || 5000, '0.0.0.0', () => {
      console.log(`🚀 API running on port ${process.env.PORT || 5000}`);
      console.log('Server is ready for requests');
      console.log('Listening on all interfaces (0.0.0.0)');
      
      // Initialize cron jobs AFTER server is listening
      setImmediate(() => {
        try {
          console.log('Initializing Cron Job Service...');
          CronJobService.initializeCronJobs();
          console.log('✅ CronJobService initialized');
          
          console.log('Initializing Verification Cron Service...');
          VerificationCronService.startVerificationCron();
          console.log('✅ VerificationCronService initialized');
          
          console.log('✅ All cron jobs started successfully');
        } catch (cronError) {
          console.error('❌ Cron jobs error:', cronError.message);
          console.error(cronError.stack);
          // Continue anyway - server can work without cron
        }
      });
    });

    // Error handler for server
    server.on('error', (err) => {
      console.error('❌ Server listen error:', err);
    });
    
    server.on('clientError', (err) => {
      console.error('Client error:', err);
    });
    
    // Keep process alive
    setInterval(() => {
      // Do nothing, just keep the event loop active
    }, 60000);
  } else {
    console.error('❌ Failed to connect to database. Please check your MySQL credentials.');
    process.exit(1);
  }
}).catch(error => {
  console.error('Server startup error:', error);
  console.error(error.stack);
  process.exit(1);
});

// Catch unhandled errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});
