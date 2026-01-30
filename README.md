# 🎯 Priyasa Affiliate Program

A complete, production-ready affiliate management platform with admin and creator interfaces, OTP-based authentication, withdrawal management, and earning tracking.

## ✨ Key Features

### For Admins
- 🔐 **Two-Factor Authentication** - WhatsApp OTP login
- 📊 **Dashboard Analytics** - Real-time stats on creators, approvals, earnings
- 👥 **Creator Management** - Approve, reject, view creator applications
- 💰 **Withdrawal Management** - Process, approve, and track payout requests
- 📋 **Reporting** - Detailed reports on creator performance and earnings

### For Creators
- 📝 **Registration** - Easy onboarding with bank details and OTP verification
- 🎯 **Status Tracking** - Check application approval status in real-time
- 💸 **Earnings Dashboard** - Track referrals, commissions, and total earnings
- 🔗 **Referral Links** - Generate and share unique referral codes
- 💳 **Withdrawal Requests** - Request payouts with instant processing
- 📱 **Multi-Channel Notifications** - Updates via WhatsApp and Email

## 🏗️ Architecture

- **Backend API:** Node.js + Express (Port 5000)
- **Admin UI:** Next.js 14 with TypeScript + Tailwind (Port 3001)
- **Creator UI:** Next.js 14 with TypeScript + Tailwind (Port 3000)
- **Database:** MySQL 8.0 with Sequelize ORM
- **Authentication:** JWT + Dual OTP (WhatsApp + Email)
- **Services:** Twilio (WhatsApp), Nodemailer (Email)

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm 9+
- MySQL 8.0+
- Twilio account (WhatsApp)
- Gmail account (Email OTP)

### Setup Backend

```bash
cd backend-api
npm install
cp .env.example .env
# Configure with your database, Twilio, and Gmail credentials
npm run migrate   # Setup database
npm run dev       # Start server
```

**Backend .env:**
```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=priyasa_user
DB_PASSWORD=secure_password
DB_NAME=priyasa_affiliate

# JWT
JWT_SECRET=your_super_secret_jwt_key_32_chars_minimum
JWT_EXPIRY=7d

# Email (Gmail)
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_specific_password

# WhatsApp (Twilio)
TWILIO_ACCOUNT_SID=ACxxxxxxx
TWILIO_AUTH_TOKEN=your_token
TWILIO_WHATSAPP_NUMBER=+14155238886

# URLs
PORT=5000
NODE_ENV=development
CREATOR_APP_URL=http://localhost:3000
ADMIN_APP_URL=http://localhost:3001
```

### Setup Admin UI

```bash
cd admin-ui
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:5000/api" > .env.local
npm run dev
```

**Admin runs on:** http://localhost:3001/admin/login

### Setup Creator UI

```bash
cd creator-ui
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:5000/api" > .env.local
npm run dev
```

**Creator runs on:** http://localhost:3000/creator/register
## 📚 API Documentation

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for complete endpoint documentation with request/response examples.

### Quick API Summary

**Admin Endpoints:**
```
POST   /api/admin/login                    # Send OTP to phone
POST   /api/admin/verify-otp               # Verify OTP, get token
GET    /api/admin/dashboard                # Dashboard stats
GET    /api/admin/creators                 # List creators
POST   /api/admin/creators/:id/approve     # Approve creator
POST   /api/admin/creators/:id/reject      # Reject creator
GET    /api/admin/withdrawals              # Withdrawal requests
POST   /api/admin/withdrawals/:id/approve  # Start processing
POST   /api/admin/withdrawals/:id/complete # Mark complete
```

**Creator Endpoints:**
```
POST   /api/creator/login                  # Register or login
POST   /api/creator/verify-otp             # Verify OTP, get token
GET    /api/creator/status                 # Check approval
GET    /api/creator/referral-stats         # Referral performance
GET    /api/creator/withdrawals            # Withdrawal history
POST   /api/creator/withdrawals            # Request withdrawal
PATCH  /api/creator/profile                # Update profile
```

## 🔐 Authentication

### Admin Login Flow
```
1. Phone number → OTP sent via WhatsApp
2. Enter OTP → JWT token issued
3. Token valid for 7 days
```

### Creator Registration Flow
```
1. Email, password, phone, bank details
2. OTP sent via WhatsApp + Email
3. Verify OTP → Account created
4. Redirects to status page (pending approval)
```

### Creator Login Flow
```
1. Email + password
2. OTP sent via WhatsApp + Email
3. Verify OTP → JWT token
4. Access dashboard
```

## 📁 Project Structure

```
priyasa-affiliate-program/
├── backend-api/
│   ├── src/
│   │   ├── app.js              # Express app
│   │   ├── server.js           # Server entry
│   │   ├── config/
│   │   │   └── db.js           # MySQL config
│   │   ├── controllers/        # Business logic
│   │   ├── routes/             # API routes
│   │   │   ├── admin.routes.js
│   │   │   └── creator.routes.js
│   │   ├── models/             # Sequelize models
│   │   ├── middlewares/
│   │   │   ├── adminAuth.js
│   │   │   └── creatorAuth.js
│   │   └── services/
│   │       └── emailService.js # OTP emails
│   ├── .env
│   └── package.json
│
├── admin-ui/                   # Admin Next.js app
│   ├── app/
│   │   ├── admin/
│   │   │   ├── login/          # /admin/login
│   │   │   ├── dashboard/      # /admin/dashboard
│   │   │   └── withdrawals/    # /admin/withdrawals
│   │   └── layout.tsx
│   ├── .env.local
│   └── package.json
│
├── creator-ui/                 # Creator Next.js app
│   ├── app/
│   │   ├── creator/
│   │   │   ├── register/       # /creator/register
│   │   │   ├── login/          # /creator/login
│   │   │   ├── status/         # /creator/status
│   │   │   ├── dashboard/      # /creator/dashboard
│   │   │   └── withdrawals/    # /creator/withdrawals
│   │   └── layout.tsx
│   ├── .env.local
│   └── package.json
│
├── API_DOCUMENTATION.md        # Complete API reference
├── SETUP_GUIDE.md             # Installation guide
└── README.md                  # This file
```

## 🎨 UI Pages

### Admin Dashboard
- **Routes:** `/admin/login`, `/admin/dashboard`, `/admin/withdrawals`
- **Design:** Nykaa-style purple gradient, professional tables
- **Features:** Creator approval, withdrawal management, analytics

### Creator Interface
- **Routes:** `/creator/register`, `/creator/login`, `/creator/status`, `/creator/dashboard`, `/creator/withdrawals`
- **Design:** Modern gradient cards, responsive layout
- **Features:** Registration, earnings tracking, referral sharing

## 💾 Database

**MySQL Tables:**
- `admins` - Admin accounts
- `creators` - Creator accounts & profiles
- `withdrawals` - Withdrawal requests
- `otp_logs` - OTP tracking

**Key Relationships:**
```
creators (1) ─→ (many) withdrawals
```

## 🔑 Key Technologies

### Backend
- Express.js - Web framework
- Sequelize - ORM
- MySQL2 - Database driver
- JWT - Authentication
- Bcryptjs - Password hashing
- Nodemailer - Email service
- Twilio - WhatsApp service
- Axios - HTTP client

### Frontend
- Next.js 14 - React framework
- TypeScript - Type safety
- Tailwind CSS - Styling
- Axios - API calls
- React Hooks - State management

## 📊 Database Schema

### Creators Table
```sql
CREATE TABLE creators (
  id VARCHAR(36) PRIMARY KEY,
  email VARCHAR(255) UNIQUE,
  phone VARCHAR(20) UNIQUE,
  name VARCHAR(100),
  passwordHash VARCHAR(255),
  status ENUM('pending','approved','rejected','blocked'),
  bankAccount JSON,
  totalEarnings DECIMAL(12,2),
  commissionRate INT DEFAULT 10,
  referralCode VARCHAR(20),
  createdAt TIMESTAMP,
  approvedAt TIMESTAMP
);
```

### Withdrawals Table
```sql
CREATE TABLE withdrawals (
  id VARCHAR(36) PRIMARY KEY,
  creatorId VARCHAR(36),
  amount DECIMAL(12,2),
  status ENUM('pending','processing','completed','failed'),
  requestedAt TIMESTAMP,
  processedAt TIMESTAMP,
  FOREIGN KEY (creatorId) REFERENCES creators(id)
);
```

## 🧪 Testing

### Test Credentials
- Admin Phone: +919000000000
- Creator Email: test@example.com
- Password: Test123!

### Test Workflow
1. Admin login → View pending creators
2. Creator register → Verify OTP → Check status
3. Admin approve → Creator gets notification
4. Creator request withdrawal → Admin process

## 📖 Documentation Files

- **[API_DOCUMENTATION.md](./API_DOCUMENTATION.md)** - Complete API reference with examples
- **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** - Installation, configuration, deployment

## 🚀 Deployment

### Docker
```bash
docker-compose up -d
```

### AWS/Linux
```bash
# Install dependencies
npm install -g pm2

# Start services
pm2 start npm --name backend -- --prefix backend-api start
pm2 start npm --name admin -- --prefix admin-ui start

# Save PM2 config
pm2 save
pm2 startup
```

## 🔒 Security Features

✅ JWT token-based auth  
✅ Two-factor auth (WhatsApp OTP)  
✅ Password hashing (bcryptjs)  
✅ SQL injection prevention  
✅ CORS protection  
✅ Rate limiting  
✅ Secure email delivery  
✅ Session timeout  

## 📞 Support

- **Documentation:** [API_DOCUMENTATION.md](./API_DOCUMENTATION.md), [SETUP_GUIDE.md](./SETUP_GUIDE.md)
- **Email:** developers@priyasa.com
- **Issues:** GitHub Issues

## 📄 License

MIT License - See LICENSE file

## 🤝 Contributing

1. Fork repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push branch: `git push origin feature/amazing-feature`
5. Open Pull Request

## 🎯 Roadmap

**Phase 1 (Current):** Core Platform ✅
- User authentication
- Admin & creator UIs
- Withdrawal management

**Phase 2 (Upcoming):** Payments & Analytics
- Razorpay integration
- Performance analytics
- Automated approvals

**Phase 3 (Future):** Advanced Features
- Mobile apps
- Campaign management
- Advanced reporting
- Third-party APIs

---

**Status:** Production Ready ✅  
**Version:** 1.0.0  
**Last Updated:** January 2024

Made with 💜 for Priyasa Affiliate Program
  "exp": 1234567890
}
```

### OTP Security

- ✅ Generated server-side (cryptographically secure)
- ✅ Hashed with bcryptjs before storage
- ✅ 10-minute expiry
- ✅ 5 max attempts
- ✅ Automatically invalidated after verification

## 📊 Admin Dashboard Features

- **Statistics:** Total creators, approved, pending, rejected, total earnings
- **Creator Management:** View, approve, reject applications
- **Withdrawal Tracking:** Monitor all withdrawal requests
- **Role-Based Access:** Only admins can access dashboard

## 👥 Creator Status

- **Pending:** Application submitted, awaiting approval
- **Approved:** Eligible to earn commissions
- **Rejected:** Application rejected by admin
- **Blocked:** Temporarily blocked from earning

## 🔒 Security Features

- ✅ **JWT Authentication:** Stateless, secure tokens
- ✅ **OTP-Based:** Industry-standard OTP flow
- ✅ **Password Hashing:** bcryptjs with salt rounds 10
- ✅ **CORS Enabled:** Cross-origin requests support
- ✅ **Role-Based Access Control:** Admin vs Creator separation
- ✅ **Error Handling:** Comprehensive error messages
- ✅ **Rate Limiting:** Ready to implement with express-rate-limit

## 📁 Folder Structure

```
priyasa-affiliate/
├── backend-api/
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
│   ├── .env (git ignored)
│   ├── package.json
│   └── README.md
├── admin-ui/
│   ├── app/
│   │   ├── login/
│   │   ├── dashboard/
│   │   ├── creators/
│   │   └── withdrawals/
│   ├── lib/
│   ├── middleware.ts
│   ├── .env.local (git ignored)
│   ├── package.json
│   └── README.md
└── IMPLEMENTATION_CHECKLIST.md
```

## 🌐 Deployment

### Prerequisites
- Hostinger Node.js hosting
- MongoDB Atlas account
- Domain name

### Steps
1. Create two Node.js apps in Hostinger (API & Admin UI)
2. Set environment variables in Hostinger panel
3. Update MongoDB URI to Atlas cluster
4. Deploy code via git or FTP
5. Configure custom domains
6. Enable SSL certificates

### Environment Variables (Production)
```env
# Backend
PORT=5000
JWT_SECRET=<strong-random-key>
MONGO_URI=<mongodb-atlas-uri>
ADMIN_EMAIL=admin@yoursite.com
NODE_ENV=production

# Frontend
NEXT_PUBLIC_API_URL=https://api.yoursite.com
```

## 🧪 Testing

### Admin Login Flow
1. Visit http://localhost:3000/login
2. Enter admin credentials
3. Check backend console for OTP
4. Enter OTP in UI
5. Redirected to dashboard

### Test Admin Credentials
```
Email: admin@priyasa.com
Password: adminpassword123
OTP: Check console logs
```

## 📝 Seed Data

To add test data, create a seed script:

```javascript
// scripts/seed.js
const Admin = require('../src/models/Admin');
const Creator = require('../src/models/Creator');

// Create test admin
await Admin.create({
  email: 'admin@priyasa.com',
  password: 'adminpassword123',
  name: 'Admin User'
});

// Create test creator
await Creator.create({
  email: 'creator@example.com',
  password: 'creator123',
  name: 'Test Creator',
  status: 'pending'
});
```

## 🔄 API Rate Limiting (TODO)

Install and configure:
```bash
npm install express-rate-limit
```

Apply to login routes to prevent brute-force attacks.

## 📧 Email Notifications (TODO)

Setup email service for OTP delivery:
```bash
npm install nodemailer
```

Replace `console.log()` OTP with email sending.

## 🚨 Error Codes

| Code | Message | Cause |
|------|---------|-------|
| 400 | Missing fields | Email/password/OTP not provided |
| 401 | Invalid credentials | Wrong email/password |
| 401 | Invalid OTP | Wrong or expired OTP |
| 403 | Forbidden | Wrong role for endpoint |
| 404 | Not found | Resource doesn't exist |
| 500 | Server error | Unexpected error |

## 📞 Support

For issues or questions:
1. Check IMPLEMENTATION_CHECKLIST.md
2. Review backend logs: `npm run dev`
3. Check browser console for frontend errors
4. Verify MongoDB connection

## 📄 License

MIT License - Priyasa Affiliate Program

## 🎯 Roadmap

### Phase 1 (Current) ✅
- [x] Admin authentication & OTP
- [x] Admin dashboard
- [x] Creator management (approve/reject)
- [x] Withdrawal tracking

### Phase 2 (TODO)
- [ ] Creator authentication & dashboard
- [ ] Email notifications
- [ ] Commission calculation
- [ ] Payment integration

### Phase 3 (TODO)
- [ ] Mobile app API
- [ ] Analytics & reporting
- [ ] Referral tracking
- [ ] Automated withdrawals

---

**Status:** MVP Ready (Admin Panel)
**Last Updated:** January 28, 2026
#   p r i y a s a _ a f f i l i a t e  
 "# priyasa_affiliate" 
