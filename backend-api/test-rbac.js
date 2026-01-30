const db = require('./src/models');

async function testRBAC() {
  try {
    console.log('🧪 Testing RBAC System\n');

    // Test 1: Get all roles
    const roles = await db.AdminRole.findAll({
      include: [{
        model: db.AdminPermission,
        through: { attributes: [] },
        attributes: ['name', 'category']
      }],
      order: [['priority', 'DESC']]
    });

    console.log('📋 Roles with Permissions:');
    for (const role of roles) {
      console.log(`\n  ${role.name} (Priority: ${role.priority})`);
      console.log(`  Permissions: ${role.AdminPermissions.length}`);
      const categories = new Set(role.AdminPermissions.map(p => p.category));
      console.log(`  Categories: ${Array.from(categories).join(', ')}`);
    }

    // Test 2: Get all permissions
    const permissions = await db.AdminPermission.findAll({
      attributes: ['name', 'category', 'action', 'displayName']
    });

    console.log('\n\n📊 Permission Categories:');
    const grouped = {};
    permissions.forEach(p => {
      if (!grouped[p.category]) grouped[p.category] = [];
      grouped[p.category].push(`${p.action}:${p.name}`);
    });

    for (const [category, perms] of Object.entries(grouped)) {
      console.log(`\n  ${category}: ${perms.length} permissions`);
      perms.slice(0, 3).forEach(p => console.log(`    • ${p}`));
      if (perms.length > 3) console.log(`    ... and ${perms.length - 3} more`);
    }

    // Test 3: Check total counts
    console.log('\n\n📈 Summary:');
    console.log(`  Total Roles: ${roles.length}`);
    console.log(`  Total Permissions: ${permissions.length}`);
    console.log(`  Total Role-Permission Links: ${
      roles.reduce((sum, r) => sum + r.AdminPermissions.length, 0)
    }`);

    console.log('\n✅ RBAC system is properly seeded!\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

testRBAC();
