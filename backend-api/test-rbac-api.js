// Test script to verify RBAC API endpoints
const http = require('http');

// Test helper
function makeRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: { raw: data } });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function test() {
  console.log('🧪 Testing RBAC API Endpoints\n');

  try {
    // Test 1: Get permissions
    console.log('📋 Test 1: GET /admin/permissions');
    const permsRes = await makeRequest('GET', '/admin/permissions');
    console.log(`   Status: ${permsRes.status}`);
    if (permsRes.data && permsRes.data.data) {
      const permissions = permsRes.data.data;
      console.log(`   ✅ Retrieved ${Object.keys(permissions).length} permission categories`);
      for (const [category, perms] of Object.entries(permissions)) {
        console.log(`      • ${category}: ${perms.length} permissions`);
      }
    } else {
      console.log(`   ⚠️ Response:`, JSON.stringify(permsRes.data).substring(0, 100));
    }

    // Test 2: Get roles
    console.log('\n📋 Test 2: GET /admin/roles');
    const rolesRes = await makeRequest('GET', '/admin/roles');
    console.log(`   Status: ${rolesRes.status}`);
    if (rolesRes.data && rolesRes.data.data) {
      const roles = rolesRes.data.data;
      console.log(`   ✅ Retrieved ${roles.length} roles:`);
      roles.forEach(role => {
        const permCount = role.AdminPermissions ? role.AdminPermissions.length : 0;
        console.log(`      • ${role.name} (${permCount} permissions, priority: ${role.priority})`);
      });
    } else {
      console.log(`   ⚠️ Response:`, JSON.stringify(rolesRes.data).substring(0, 100));
    }

    // Test 3: Get creators (should need permission)
    console.log('\n📋 Test 3: GET /admin/creators (permission check)');
    const creatorsRes = await makeRequest('GET', '/admin/creators');
    console.log(`   Status: ${creatorsRes.status}`);
    if (creatorsRes.status === 401) {
      console.log(`   ✅ Correctly returns 401 (no authentication)`);
    } else if (creatorsRes.status === 403) {
      console.log(`   ✅ Correctly returns 403 (insufficient permissions)`);
    } else if (creatorsRes.status === 200) {
      console.log(`   ⚠️ Returns 200 (expected 401/403 without proper auth)`);
    }

    // Test 4: Get audit logs
    console.log('\n📋 Test 4: GET /admin/audit-logs');
    const auditRes = await makeRequest('GET', '/admin/audit-logs');
    console.log(`   Status: ${auditRes.status}`);
    if (auditRes.data && auditRes.data.data) {
      console.log(`   ✅ Retrieved audit logs`);
      console.log(`   Logs count: ${auditRes.data.data.length}`);
    } else {
      console.log(`   ⚠️ Response:`, JSON.stringify(auditRes.data).substring(0, 100));
    }

    console.log('\n✅ RBAC API Tests Complete\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

test();
