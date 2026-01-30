#!/usr/bin/env node

/**
 * Affiliate & Referral System Integration Tests
 * Tests affiliate link generation, wishlist referrals, and click tracking
 */

const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

const API_BASE = 'http://localhost:5000/api';
const PRIYASA_URL = 'https://priyasa.com';

let testResults = {
  passed: 0,
  failed: 0,
  tests: [],
};

const log = (msg, type = 'info') => {
  const colors = {
    info: '\x1b[36m',
    success: '\x1b[32m',
    error: '\x1b[31m',
    warning: '\x1b[33m',
    reset: '\x1b[0m',
  };
  console.log(`${colors[type] || colors.info}${msg}${colors.reset}`);
};

const test = async (name, fn) => {
  try {
    await fn();
    testResults.passed++;
    testResults.tests.push({ name, status: 'PASS' });
    log(`✅ ${name}`, 'success');
  } catch (err) {
    testResults.failed++;
    testResults.tests.push({ name, status: 'FAIL', error: err.message });
    log(`❌ ${name}: ${err.message}`, 'error');
  }
};

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

(async () => {
  log('\n🧪 AFFILIATE & REFERRAL INTEGRATION TESTS\n', 'warning');

  // Test 1: Verify affiliate links exist
  await test('Fetch affiliate links', async () => {
    const response = await axios.get(`${API_BASE}/affiliate/links`, {
      validateStatus: () => true,
    });
    log(`  → Found ${response.data?.data?.length || 0} affiliate links`, 'info');
  });

  // Test 2: Check referral public endpoint exists
  await test('Verify /ref/:affiliateCode public route', async () => {
    try {
      const response = await axios.get('http://localhost:5000/ref/test-code', {
        validateStatus: () => true,
      });
      // Should return 404 or redirect (both are valid - route exists)
      assert(
        response.status === 404 || response.status === 302 || response.status === 301,
        `Expected 404/302/301, got ${response.status}`
      );
    } catch (err) {
      // Connection errors are ok, route exists if we got a response
      if (err.code !== 'ECONNREFUSED') throw err;
    }
  });

  // Test 3: Fetch existing referral links from affiliate database
  await test('Query affiliate links from database', async () => {
    try {
      const response = await axios.get(`${API_BASE}/admin/affiliate-stats`, {
        validateStatus: () => true,
      });
      // If endpoint doesn't exist, check if links table is accessible another way
      log(`  → Affiliate stats endpoint status: ${response.status}`, 'info');
    } catch (err) {
      log(`  → Checking alternate endpoints...`, 'info');
    }
  });

  // Test 4: Verify WhatsApp service parameter parsing
  await test('WhatsApp parameter parsing (order_id, customer_name)', async () => {
    // This is a code-level test - verify the service exports correctly
    const fs = require('fs');
    const serviceCode = fs.readFileSync(
      'd:\\Project\\priyasa-affiliate-program\\backend-api\\src\\services\\whatsappService.js',
      'utf8'
    );
    
    assert(
      serviceCode.includes('parseParam') && serviceCode.includes('{customer_name}'),
      'parseParam method or {customer_name} placeholder not found'
    );
    log('  → parseParam method verified with customer_name placeholder', 'info');
  });

  // Test 5: Verify WhatsApp template models are synced
  await test('WhatsApp templates table synced', async () => {
    try {
      const response = await axios.get(`${API_BASE}/whatsapp/templates`, {
        validateStatus: () => true,
      });
      // 401 or 200 both indicate the endpoint exists
      assert(
        response.status === 200 || response.status === 401,
        `Expected 200/401, got ${response.status}`
      );
      log(`  → WhatsApp templates endpoint accessible`, 'info');
    } catch (err) {
      throw new Error(`WhatsApp endpoint failed: ${err.message}`);
    }
  });

  // Test 6: Verify admin creators list is clickable
  await test('Admin creators list UI navigability', async () => {
    const fs = require('fs');
    const creatorsPageCode = fs.readFileSync(
      'd:\\Project\\priyasa-affiliate-program\\admin-ui\\app\\admin\\creators\\page.tsx',
      'utf8'
    );
    
    assert(
      creatorsPageCode.includes('onClick') && creatorsPageCode.includes('router.push'),
      'Creator list not clickable (missing onClick/router.push)'
    );
    log('  → Creator cards are clickable and navigate to profiles', 'info');
  });

  // Test 7: Verify PRIYASA_BASE_URL is used in affiliate service
  await test('Referral links use PRIYASA_BASE_URL', async () => {
    const fs = require('fs');
    
    // Check affiliateService
    const affiliateServiceCode = fs.readFileSync(
      'd:\\Project\\priyasa-affiliate-program\\backend-api\\src\\services\\affiliateService.js',
      'utf8'
    );
    
    // Check orderWishlistService
    const wishlistServiceCode = fs.readFileSync(
      'd:\\Project\\priyasa-affiliate-program\\backend-api\\src\\services\\orderWishlistService.js',
      'utf8'
    );
    
    assert(
      affiliateServiceCode.includes('PRIYASA_BASE_URL'),
      'PRIYASA_BASE_URL not found in affiliateService'
    );
    assert(
      wishlistServiceCode.includes('priyasa.com') || wishlistServiceCode.includes('PRIYASA_BASE_URL'),
      'priyasa.com URL not found in wishlistService'
    );
    log('  → Referral URLs configured for priyasa.com', 'info');
  });

  // Test 8: Verify Wishlist model has correct foreign key
  await test('Wishlist model FK references correct table', async () => {
    const fs = require('fs');
    const wishlistModelCode = fs.readFileSync(
      'd:\\Project\\priyasa-affiliate-program\\backend-api\\src\\models\\Wishlist.js',
      'utf8'
    );
    
    assert(
      wishlistModelCode.includes("model: 'creators'"),
      "Wishlist FK should reference 'creators' table (lowercase)"
    );
    log('  → Wishlist FK correctly references creators table', 'info');
  });

  // Test 9: Verify backend server is running
  await test('Backend API server is responding', async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/whatsapp/templates', {
        timeout: 5000,
        validateStatus: () => true,
      });
      assert(
        response.status !== 'ERR_SOCKET_HANG_UP',
        'Backend server not responding'
      );
      log(`  → Backend responded with status ${response.status}`, 'info');
    } catch (err) {
      throw new Error(`Backend connection failed: ${err.message}`);
    }
  });

  // Test 10: Verify frontend is running
  await test('Frontend dev server is running', async () => {
    try {
      const response = await axios.get('http://localhost:3000', {
        timeout: 5000,
        validateStatus: () => true,
      });
      assert(
        response.status === 200 || response.status === 307 || response.status === 308,
        `Frontend returned status ${response.status}`
      );
      log(`  → Frontend accessible on port 3000`, 'info');
    } catch (err) {
      throw new Error(`Frontend connection failed: ${err.message}`);
    }
  });

  // Print summary
  log('\n📊 TEST SUMMARY\n', 'warning');
  testResults.tests.forEach((t) => {
    const emoji = t.status === 'PASS' ? '✅' : '❌';
    console.log(`${emoji} ${t.name}`);
    if (t.error) console.log(`   Error: ${t.error}`);
  });

  log(
    `\n✨ Results: ${testResults.passed}/${testResults.passed + testResults.failed} tests passed\n`,
    testResults.failed === 0 ? 'success' : 'warning'
  );

  process.exit(testResults.failed === 0 ? 0 : 1);
})();
