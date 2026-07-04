process.env.NODE_ENV = 'production';
import { connectDB } from './database/database.connection.js';
import {
  User,
  Asset,
  Vehicle,
  FuelLog,
  Role,
  Permission,
  SupervisorDelegate,
  Task,
  Notification,
  AuditLog,
  Branch
} from './database/models/index.js';

async function testQuery(name, fn) {
  try {
    await fn();
    console.log(`[${name}] QUERY SUCCESS!`);
  } catch (err) {
    console.error(`[${name}] QUERY ERROR:`, err.message);
    if (err.stack) {
      console.error(err.stack);
    }
  }
}

async function run() {
  await connectDB();
  console.log('--- STARTING DETAILED SCHEMAS AUDIT ---');

  // Users Include
  await testQuery('Users (with Role and Branch)', async () => {
    await User.findAndCountAll({
      include: [
        { model: Role, as: "roleDetails", required: false },
        { model: Branch, as: "directBranch", required: false }
      ]
    });
  });

  // Assets Include
  await testQuery('Assets', async () => {
    // Let's check if there are associations. Assets usually has direct branch.
    await Asset.findAndCountAll({
      include: [{ model: Branch, as: "branch", required: false }]
    });
  });

  // Audit Logs Include
  await testQuery('Audit Logs', async () => {
    await AuditLog.findAndCountAll({
      include: [{ model: User, as: "actor", attributes: ['id', 'name'] }]
    });
  });

  // Fuel Logs Include
  await testQuery('Fuel Logs', async () => {
    await FuelLog.findAndCountAll({
      include: [
        { model: Vehicle, as: "vehicle", required: false },
        { model: User, as: "delegate", required: false }
      ]
    });
  });

  // Roles Include
  await testQuery('Roles (with permissions)', async () => {
    await Role.findAndCountAll({
      include: [{ model: Permission, as: "permissions", required: false }]
    });
  });

  // Supervisor Delegates Include
  await testQuery('Supervisor Delegates', async () => {
    await SupervisorDelegate.findAndCountAll({
      include: [
        { model: User, as: "supervisor", required: false },
        { model: User, as: "delegate", required: false }
      ]
    });
  });

  // Tasks Include
  await testQuery('Tasks', async () => {
    await Task.findAndCountAll({
      include: [
        { model: User, as: "assignedTo", required: false },
        { model: User, as: "assignedBy", required: false },
        { model: Branch, as: "branch", required: false }
      ]
    });
  });

  // Vehicles Include
  await testQuery('Vehicles', async () => {
    await Vehicle.findAndCountAll({
      include: [{ model: Branch, as: "branch", required: false }]
    });
  });

  process.exit(0);
}

run();
