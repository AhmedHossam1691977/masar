process.env.NODE_ENV = 'production';
import { connectDB } from './database/database.connection.js';
import { User, Role, Permission } from './database/models/index.js';

// Import controller functions
import { allUsers } from './src/module/user/user.controller.js';
import { allAssets } from './src/module/assets/assets.controller.js';
import { allAuditLogs } from './src/module/audit/audit.controller.js';
import { allFuelLogs } from './src/module/fuel-logs/fuel-logs.controller.js';
import { allNotifications } from './src/module/notifications/notifications.controller.js';
import { allRoles } from './src/module/roles-permissions/roles-permissions.controller.js';
import { allPermissions } from './src/module/roles-permissions/roles-permissions.controller.js';
import { allSupervisorDelegates } from './src/module/supervisor-delegates/supervisor-delegates.controller.js';
import { allTasks } from './src/module/tasks/tasks.controller.js';
import { allVehicles } from './src/module/vehicles/vehicles.controller.js';

async function run() {
  await connectDB();

  // Load superadmin user
  const superAdmin = await User.findOne({
    where: { email: "superadmin@masar.local" },
    include: [{
      model: Role,
      as: "roleDetails",
      include: [{ model: Permission, as: "permissions" }]
    }]
  });

  const handlers = [
    { name: 'allUsers', fn: allUsers },
    { name: 'allAssets', fn: allAssets },
    { name: 'allAuditLogs', fn: allAuditLogs },
    { name: 'allFuelLogs', fn: allFuelLogs },
    { name: 'allNotifications', fn: allNotifications },
    { name: 'allRoles', fn: allRoles },
    { name: 'allPermissions', fn: allPermissions },
    { name: 'allSupervisorDelegates', fn: allSupervisorDelegates },
    { name: 'allTasks', fn: allTasks },
    { name: 'allVehicles', fn: allVehicles }
  ];

  for (const h of handlers) {
    console.log(`\n=== Testing handler: ${h.name} ===`);
    const req = {
      user: superAdmin,
      query: {},
      params: {},
      body: {},
      app: {
        get(key) {
          return null; // Mock io
        }
      }
    };
    const res = {
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        console.log(`  Success! Status ${this.statusCode || 200}`, Object.keys(data));
        return this;
      }
    };
    const next = (err) => {
      console.error(`  Failed with next(err):`, err.message);
      if (err.stack) {
        console.error(err.stack);
      }
    };

    try {
      await h.fn(req, res, next);
    } catch (err) {
      console.error(`  Threw uncaught error:`, err.message);
      console.error(err.stack);
    }
  }

  process.exit(0);
}

run();
