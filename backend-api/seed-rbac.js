require('dotenv').config();
const { Sequelize } = require('sequelize');
const { v4: uuid } = require('uuid');

// Initialize Sequelize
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

// Define models
const AdminRole = sequelize.define('AdminRole', {
  id: { type: Sequelize.CHAR(36), primaryKey: true },
  name: { type: Sequelize.STRING, unique: true },
  displayName: { type: Sequelize.STRING },
  description: { type: Sequelize.TEXT },
  priority: { type: Sequelize.INTEGER, defaultValue: 0 },
}, { timestamps: true, tableName: 'admin_roles' });

const AdminPermission = sequelize.define('AdminPermission', {
  id: { type: Sequelize.CHAR(36), primaryKey: true },
  name: { type: Sequelize.STRING, unique: true },
  displayName: { type: Sequelize.STRING },
  description: { type: Sequelize.TEXT },
  category: { type: Sequelize.STRING },
  action: { type: Sequelize.STRING },
  resource: { type: Sequelize.STRING },
}, { timestamps: true, tableName: 'admin_permissions' });

const AdminRolePermission = sequelize.define('AdminRolePermission', {
  id: { type: Sequelize.CHAR(36), primaryKey: true },
  roleId: { type: Sequelize.CHAR(36) },
  permissionId: { type: Sequelize.CHAR(36) },
}, { timestamps: true, tableName: 'admin_role_permissions' });

async function seedRBACData() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected\n');

    // Define all permissions
    const permissions = [
      // Creator Management
      { name: 'creator:view', displayName: 'View Creators', category: 'creator_management', action: 'read', resource: 'creator' },
      { name: 'creator:approve', displayName: 'Approve Creators', category: 'creator_management', action: 'approve', resource: 'creator' },
      { name: 'creator:reject', displayName: 'Reject Creators', category: 'creator_management', action: 'reject', resource: 'creator' },
      { name: 'creator:suspend', displayName: 'Suspend Creators', category: 'creator_management', action: 'suspend', resource: 'creator' },
      { name: 'creator:block', displayName: 'Block Creators (Fraud)', category: 'creator_management', action: 'suspend', resource: 'creator' },
      { name: 'creator:edit', displayName: 'Edit Creator Details', category: 'creator_management', action: 'update', resource: 'creator' },

      // Commission Control
      { name: 'commission:view', displayName: 'View Commission Rules', category: 'commission_control', action: 'read', resource: 'commission' },
      { name: 'commission:create', displayName: 'Create Commission Rules', category: 'commission_control', action: 'create', resource: 'commission' },
      { name: 'commission:edit', displayName: 'Edit Commission Rules', category: 'commission_control', action: 'update', resource: 'commission' },
      { name: 'commission:delete', displayName: 'Delete Commission Rules', category: 'commission_control', action: 'delete', resource: 'commission' },
      { name: 'commission:override_creator', displayName: 'Override Creator Commission', category: 'commission_control', action: 'update', resource: 'commission' },
      { name: 'commission:override_product', displayName: 'Override Product Commission', category: 'commission_control', action: 'update', resource: 'commission' },

      // WhatsApp Control
      { name: 'whatsapp:view', displayName: 'View WhatsApp Templates', category: 'whatsapp_control', action: 'read', resource: 'whatsapp' },
      { name: 'whatsapp:create_template', displayName: 'Create WhatsApp Templates', category: 'whatsapp_control', action: 'create', resource: 'whatsapp' },
      { name: 'whatsapp:edit_template', displayName: 'Edit WhatsApp Templates', category: 'whatsapp_control', action: 'update', resource: 'whatsapp' },
      { name: 'whatsapp:delete_template', displayName: 'Delete WhatsApp Templates', category: 'whatsapp_control', action: 'delete', resource: 'whatsapp' },
      { name: 'whatsapp:send_manual', displayName: 'Send Manual Messages', category: 'whatsapp_control', action: 'create', resource: 'whatsapp' },
      { name: 'whatsapp:broadcast', displayName: 'Send Broadcasts', category: 'whatsapp_control', action: 'create', resource: 'whatsapp' },

      // Financial/Earnings
      { name: 'financial:view', displayName: 'View Financial Data', category: 'financial', action: 'read', resource: 'financial' },
      { name: 'financial:adjust_earnings', displayName: 'Manually Adjust Earnings', category: 'financial', action: 'update', resource: 'financial' },
      { name: 'financial:reverse_commission', displayName: 'Reverse Commissions', category: 'financial', action: 'update', resource: 'financial' },
      { name: 'financial:manage_withdrawals', displayName: 'Manage Withdrawal Requests', category: 'financial', action: 'update', resource: 'financial' },

      // Settings
      { name: 'settings:view', displayName: 'View Settings', category: 'settings', action: 'read', resource: 'settings' },
      { name: 'settings:edit', displayName: 'Edit Settings', category: 'settings', action: 'update', resource: 'settings' },
      { name: 'settings:api_keys', displayName: 'Manage API Keys', category: 'settings', action: 'update', resource: 'settings' },

      // Analytics
      { name: 'analytics:view_all', displayName: 'View All Analytics', category: 'analytics', action: 'view_analytics', resource: 'analytics' },
      { name: 'analytics:view_limited', displayName: 'View Limited Analytics', category: 'analytics', action: 'view_analytics', resource: 'analytics' },

      // Audit & Admin Management
      { name: 'audit:view', displayName: 'View Audit Logs', category: 'audit', action: 'read', resource: 'audit' },
      { name: 'admin:manage_admins', displayName: 'Manage Admin Users', category: 'audit', action: 'manage_settings', resource: 'admin' },
      { name: 'admin:manage_roles', displayName: 'Manage Roles & Permissions', category: 'audit', action: 'manage_settings', resource: 'admin' },
    ];

    // Create permissions
    const createdPermissions = {};
    for (const perm of permissions) {
      const [permission] = await AdminPermission.findOrCreate({
        where: { name: perm.name },
        defaults: {
          id: uuid(),
          displayName: perm.displayName,
          description: perm.displayName,
          category: perm.category,
          action: perm.action,
          resource: perm.resource,
        }
      });
      createdPermissions[perm.name] = permission.id;
    }
    console.log(`✅ Created/Found ${Object.keys(createdPermissions).length} permissions\n`);

    // Define roles with their permissions
    const roles = [
      {
        id: uuid(),
        name: 'super_admin',
        displayName: 'Super Admin',
        description: 'Full system access. Can manage all features, admins, and settings.',
        priority: 100,
        permissions: Object.keys(createdPermissions), // All permissions
      },
      {
        id: uuid(),
        name: 'operations_admin',
        displayName: 'Operations Admin',
        description: 'Manages creators, approvals, suspensions, and financial operations.',
        priority: 80,
        permissions: [
          'creator:view', 'creator:approve', 'creator:reject', 'creator:suspend', 'creator:edit',
          'financial:view', 'financial:manage_withdrawals',
          'audit:view', 'whatsapp:send_manual'
        ],
      },
      {
        id: uuid(),
        name: 'marketing_admin',
        displayName: 'Marketing Admin',
        description: 'Manages campaigns, WhatsApp templates, and promotional content.',
        priority: 70,
        permissions: [
          'creator:view',
          'whatsapp:view', 'whatsapp:create_template', 'whatsapp:edit_template', 'whatsapp:send_manual', 'whatsapp:broadcast',
          'analytics:view_all',
          'audit:view'
        ],
      },
      {
        id: uuid(),
        name: 'support_admin',
        displayName: 'Support Admin',
        description: 'Handles creator support, refunds, and issue resolution.',
        priority: 60,
        permissions: [
          'creator:view', 'creator:edit',
          'financial:view', 'financial:adjust_earnings', 'financial:reverse_commission',
          'whatsapp:send_manual',
          'audit:view'
        ],
      },
      {
        id: uuid(),
        name: 'analytics_readonly',
        displayName: 'Analytics (Read-Only)',
        description: 'Can view analytics and reports only. No data modification.',
        priority: 10,
        permissions: [
          'creator:view',
          'analytics:view_limited',
          'audit:view'
        ],
      },
    ];

    // Create roles and assign permissions
    for (const role of roles) {
      const [createdRole] = await AdminRole.findOrCreate({
        where: { name: role.name },
        defaults: {
          id: role.id,
          displayName: role.displayName,
          description: role.description,
          priority: role.priority,
        }
      });

      // Assign permissions to role
      for (const permName of role.permissions) {
        await AdminRolePermission.findOrCreate({
          where: {
            roleId: createdRole.id,
            permissionId: createdPermissions[permName],
          },
          defaults: {
            id: uuid(),
          }
        });
      }

      console.log(`✅ Created role: ${role.displayName} (${role.permissions.length} permissions)`);
    }

    console.log('\n✨ RBAC system seeded successfully!');
    console.log('\n📋 Roles created:');
    roles.forEach(r => console.log(`   • ${r.displayName}`));

  } catch (error) {
    console.error('❌ Error seeding RBAC:', error.message);
    process.exit(1);
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

seedRBACData();
