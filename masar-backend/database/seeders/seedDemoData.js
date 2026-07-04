import { Op } from "sequelize";
import { connectDB, sequelize } from "../database.connection.js";
import {
  ActivityLog,
  Asset,
  AssetAssignment,
  AuditLog,
  Branch,
  BranchUser,
  Chat,
  ChatMessage,
  Custody,
  DelegateLocation,
  FuelLog,
  Message,
  Notification,
  Organization,
  RepLocation,
  Role,
  Route,
  RoutePoint,
  SupervisorDelegate,
  Task,
  TaskComment,
  TaskUpdate,
  User,
  Vehicle,
  VehicleAssignment,
  VehicleCheck,
  VehicleHandover,
  VehicleStatusLog,
} from "../models/index.js";
import { BRANCH_USER_RELATION_TYPES } from "../models/BranchUser.js";

const DEMO_PASSWORD = "Demo@123456";

const firstOrCreate = async (model, where, defaults = {}) => {
  const existing = await model.findOne({ where });

  if (existing) {
    await existing.update(defaults);
    return existing;
  }

  return model.create({ ...where, ...defaults });
};

const bySlug = async (slug) => Role.findOne({ where: { slug } });

const seedDemoData = async () => {
  await connectDB();

  const roles = {
    superAdmin: await bySlug("super_admin"),
    admin: await bySlug("admin"),
    supervisor: await bySlug("supervisor"),
    rep: await bySlug("rep"),
    delegate: await bySlug("delegate"),
  };

  const organization = await firstOrCreate(
    Organization,
    { taxNumber: "DEMO-TAX-1001" },
    {
      sectionName: "Demo Organization Data",
      name: "Masar Demo Logistics",
      commercialRegister: "DEMO-CR-1001",
      status: "active",
    }
  );

  const branchCairo = await firstOrCreate(
    Branch,
    { code: "DEMO-CAI" },
    {
      name: "Cairo Operations",
      address: "Nasr City, Cairo",
      phone: "+201200000001",
      email: "cairo.branch@masar.local",
      managerName: "Mona Farouk",
      notes: "Seeded demo branch",
      latitude: 30.04442,
      longitude: 31.23571,
      organizationId: organization.id,
      status: "active",
      isActive: true,
    }
  );

  const branchGiza = await firstOrCreate(
    Branch,
    { code: "DEMO-GIZ" },
    {
      name: "Giza Distribution",
      address: "Dokki, Giza",
      phone: "+201200000002",
      email: "giza.branch@masar.local",
      managerName: "Omar Sami",
      notes: "Seeded demo branch",
      latitude: 30.01306,
      longitude: 31.20885,
      organizationId: organization.id,
      status: "active",
      isActive: true,
    }
  );

  const superAdmin = await firstOrCreate(
    User,
    { email: "superadmin@masar.local" },
    {
      name: "Masar Super Admin",
      phone: "+201000000001",
      password: DEMO_PASSWORD,
      roleId: roles.superAdmin?.id,
      branchId: branchCairo.id,
      status: "active",
      isActive: true,
      isBlocked: false,
      isDeleted: false,
    }
  );

  const admin = await firstOrCreate(
    User,
    { email: "admin.demo@masar.local" },
    {
      name: "Nadine Admin",
      phone: "+201000000002",
      password: DEMO_PASSWORD,
      roleId: roles.admin?.id,
      branchId: branchCairo.id,
      status: "active",
      isActive: true,
      isBlocked: false,
      isDeleted: false,
    }
  );

  const supervisor = await firstOrCreate(
    User,
    { email: "supervisor.demo@masar.local" },
    {
      name: "Hassan Supervisor",
      phone: "+201000000003",
      password: DEMO_PASSWORD,
      roleId: roles.supervisor?.id,
      branchId: branchCairo.id,
      status: "active",
      isActive: true,
      isBlocked: false,
      isDeleted: false,
    }
  );

  const rep = await firstOrCreate(
    User,
    { email: "rep.demo@masar.local" },
    {
      name: "Karim Rep",
      phone: "+201000000004",
      password: DEMO_PASSWORD,
      roleId: roles.rep?.id,
      branchId: branchGiza.id,
      status: "active",
      isActive: true,
      isBlocked: false,
      isDeleted: false,
    }
  );

  const delegate = await firstOrCreate(
    User,
    { email: "delegate.demo@masar.local" },
    {
      name: "Youssef Delegate",
      phone: "+201000000005",
      password: DEMO_PASSWORD,
      roleId: roles.delegate?.id,
      branchId: branchGiza.id,
      status: "active",
      isActive: true,
      isBlocked: false,
      isDeleted: false,
    }
  );

  await branchCairo.update({ supervisorId: supervisor.id });
  await branchGiza.update({ supervisorId: supervisor.id });

  await Promise.all([
    firstOrCreate(BranchUser, { branchId: branchCairo.id, userId: supervisor.id, relationType: BRANCH_USER_RELATION_TYPES.SUPERVISOR }),
    firstOrCreate(BranchUser, { branchId: branchCairo.id, userId: admin.id, relationType: BRANCH_USER_RELATION_TYPES.MEMBER }),
    firstOrCreate(BranchUser, { branchId: branchGiza.id, userId: rep.id, relationType: BRANCH_USER_RELATION_TYPES.MEMBER }),
    firstOrCreate(BranchUser, { branchId: branchGiza.id, userId: delegate.id, relationType: BRANCH_USER_RELATION_TYPES.MEMBER }),
    firstOrCreate(SupervisorDelegate, { supervisorId: supervisor.id, delegateId: delegate.id }, { isActive: true }),
  ]);

  const task1 = await firstOrCreate(
    Task,
    { title: "Deliver pharmacy order DEMO-001", assignedToId: delegate.id },
    {
      description: "Deliver a priority order to the demo pharmacy account.",
      status: "in_progress",
      priority: "high",
      assignedById: supervisor.id,
      branchId: branchGiza.id,
      dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
      locationAddress: "Dokki demo customer",
      latitude: 30.03811,
      longitude: 31.21155,
    }
  );

  const task2 = await firstOrCreate(
    Task,
    { title: "Collect signed documents DEMO-002", assignedToId: rep.id },
    {
      description: "Collect signed onboarding documents from the demo branch.",
      status: "pending",
      priority: "medium",
      assignedById: admin.id,
      branchId: branchCairo.id,
      dueAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000),
      locationAddress: "Nasr City demo office",
      latitude: 30.05661,
      longitude: 31.33011,
    }
  );

  await Promise.all([
    firstOrCreate(TaskUpdate, { taskId: task1.id, status: "in_progress" }, { userId: delegate.id, note: "Started demo delivery route." }),
    firstOrCreate(TaskComment, { taskId: task1.id, userId: supervisor.id, comment: "Call the customer before arrival." }),
    firstOrCreate(TaskUpdate, { taskId: task2.id, status: "pending" }, { userId: rep.id, note: "Documents will be collected tomorrow." }),
    firstOrCreate(TaskComment, { taskId: task2.id, userId: admin.id, comment: "Attach receipt after collection." }),
  ]);

  const chat = await firstOrCreate(
    Chat,
    { supervisorId: supervisor.id, delegateId: delegate.id },
    { lastMessageAt: new Date(), isActive: true }
  );

  await Promise.all([
    firstOrCreate(ChatMessage, { chatId: chat.id, senderId: supervisor.id, message: "Please confirm arrival time for DEMO-001." }, { readAt: new Date() }),
    firstOrCreate(ChatMessage, { chatId: chat.id, senderId: delegate.id, message: "ETA is 25 minutes." }, { readAt: null }),
    firstOrCreate(Message, { senderId: admin.id, receiverId: supervisor.id, body: "Daily demo operations report is ready." }, { branchId: branchCairo.id, isRead: false }),
  ]);

  const vehicle1 = await firstOrCreate(
    Vehicle,
    { plateNumber: "DEMO-1234" },
    {
      brand: "Toyota",
      model: "Hiace",
      year: 2023,
      color: "White",
      branchId: branchGiza.id,
      status: "in_use",
      currentOdometer: 18450,
      notes: "Seeded demo vehicle",
    }
  );

  const vehicle2 = await firstOrCreate(
    Vehicle,
    { plateNumber: "DEMO-5678" },
    {
      brand: "Nissan",
      model: "Sunny",
      year: 2022,
      color: "Silver",
      branchId: branchCairo.id,
      status: "available",
      currentOdometer: 9600,
      notes: "Seeded demo vehicle",
    }
  );

  const custody = await firstOrCreate(
    Custody,
    { itemType: "vehicle", itemId: vehicle1.id, custodianId: delegate.id },
    {
      assignedBy: supervisor.id,
      returnedAt: null,
      handoverOdometer: 18450,
      handoverFuelLevel: 72,
      receiverNotes: "Vehicle received in good condition.",
      hasReceiverIssue: false,
      conditionOnAssign: "Clean and ready",
      notes: "Active demo custody",
    }
  );

  await Promise.all([
    firstOrCreate(VehicleAssignment, { vehicleId: vehicle1.id, delegateId: delegate.id }, { assignedById: supervisor.id, startOdometer: 18450, handoverNotes: "Historical demo assignment" }),
    firstOrCreate(VehicleCheck, { vehicleId: vehicle1.id, checkedById: delegate.id }, { odometer: 18500, fuelLevel: 68, condition: "good", notes: "Morning check complete." }),
    firstOrCreate(VehicleStatusLog, { vehicleId: vehicle1.id, status: "in_use", reportedBy: supervisor.id }, { odometerReading: 18500, notes: "Vehicle assigned for demo route." }),
    firstOrCreate(VehicleHandover, { vehicleId: vehicle1.id, custodyId: custody.id, custodianId: delegate.id }, { handedOverById: supervisor.id, odometerReading: 18450, fuelLevel: 72, receiverNotes: "Accepted for route.", hasIssue: false }),
  ]);

  const laptop = await firstOrCreate(
    Asset,
    { serialNumber: "DEMO-ASSET-LAP-001" },
    {
      name: "Operations Laptop",
      type: "laptop",
      branchId: branchCairo.id,
      value: 28000,
      status: "assigned",
      notes: "Seeded demo asset",
    }
  );

  const scanner = await firstOrCreate(
    Asset,
    { serialNumber: "DEMO-ASSET-SCN-001" },
    {
      name: "Barcode Scanner",
      type: "scanner",
      branchId: branchGiza.id,
      value: 6500,
      status: "available",
      notes: "Seeded demo asset",
    }
  );

  await Promise.all([
    firstOrCreate(AssetAssignment, { assetId: laptop.id, userId: admin.id }, { assignedById: superAdmin.id, receivedAt: new Date(), handoverNotes: "Assigned for demo operations." }),
    firstOrCreate(Custody, { itemType: "asset", itemId: laptop.id, custodianId: admin.id }, { assignedBy: superAdmin.id, conditionOnAssign: "New", notes: "Demo laptop custody" }),
  ]);

  await Promise.all([
    firstOrCreate(FuelLog, { vehicleId: vehicle1.id, delegateId: delegate.id, stationName: "Demo Fuel Station" }, { userId: delegate.id, liters: 35.5, pricePerLiter: 15.5, totalCost: 550.25, odometer: 18510, odometerReading: 18510, approvedBy: supervisor.id, approvalStatus: "approved", approvedAt: new Date(), fueledAt: new Date(), recordedAt: new Date() }),
    firstOrCreate(FuelLog, { vehicleId: vehicle2.id, delegateId: rep.id, stationName: "Cairo Demo Station" }, { userId: rep.id, liters: 22, pricePerLiter: 15.5, totalCost: 341, odometer: 9620, odometerReading: 9620, approvalStatus: "pending", fueledAt: new Date(), recordedAt: new Date() }),
  ]);

  const route = await firstOrCreate(
    Route,
    { delegateId: delegate.id, taskId: task1.id },
    {
      userId: delegate.id,
      vehicleId: vehicle1.id,
      startedAt: new Date(Date.now() - 60 * 60 * 1000),
      startTime: new Date(Date.now() - 60 * 60 * 1000),
      startLat: 30.01306,
      startLng: 31.20885,
      endLat: 30.03811,
      endLng: 31.21155,
      distanceKm: 8.4,
      totalDistanceKm: 8.4,
      status: "in_progress",
    }
  );

  await Promise.all([
    firstOrCreate(RoutePoint, { routeId: route.id, sequence: 1 }, { latitude: 30.01306, longitude: 31.20885, accuracy: 8.5, speed: 0, batteryLevel: 87, sequenceNo: 1, recordedAt: new Date(Date.now() - 55 * 60 * 1000) }),
    firstOrCreate(RoutePoint, { routeId: route.id, sequence: 2 }, { latitude: 30.0264, longitude: 31.2111, accuracy: 9.2, speed: 34, batteryLevel: 84, sequenceNo: 2, recordedAt: new Date(Date.now() - 35 * 60 * 1000) }),
    firstOrCreate(RoutePoint, { routeId: route.id, sequence: 3 }, { latitude: 30.03811, longitude: 31.21155, accuracy: 7.8, speed: 12, batteryLevel: 81, sequenceNo: 3, recordedAt: new Date(Date.now() - 10 * 60 * 1000) }),
    firstOrCreate(DelegateLocation, { delegateId: delegate.id, latitude: 30.03811, longitude: 31.21155 }, { accuracy: 7.8, speed: 12, batteryLevel: 81, recordedAt: new Date() }),
    firstOrCreate(RepLocation, { userId: rep.id, latitude: 30.05661, longitude: 31.33011 }, { accuracy: 10.4, speed: 0, recordedAt: new Date() }),
  ]);

  await Promise.all([
    firstOrCreate(Notification, { userId: delegate.id, title: "New demo task assigned" }, { body: "You have a high priority delivery task.", type: "task", data: { taskId: task1.id }, isRead: false }),
    firstOrCreate(Notification, { userId: supervisor.id, title: "Fuel log approved" }, { body: "Demo fuel log has been approved.", type: "fuel", data: { vehicleId: vehicle1.id }, isRead: true, readAt: new Date() }),
    firstOrCreate(AuditLog, { actorId: superAdmin.id, action: "create", entityType: "demo_seed" }, { entityId: organization.id, newValues: { organizationId: organization.id }, ipAddress: "127.0.0.1", userAgent: "seedDemoData", metadata: { seed: true } }),
    firstOrCreate(ActivityLog, { userId: admin.id, action: "seed_demo_data", module: "database" }, { targetType: "demo_seed", targetId: organization.id, newValue: { branches: [branchCairo.id, branchGiza.id] }, ipAddress: "127.0.0.1" }),
  ]);

  await scanner.update({ status: "available" });

  const counts = {};

  for (const model of Object.values(sequelize.models)) {
    counts[model.tableName] = await model.count();
  }

  return counts;
};

seedDemoData()
  .then((counts) => {
    console.log("Demo data seeded successfully.");
    console.table(counts);
  })
  .catch((error) => {
    console.error("Demo data seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await sequelize.close();
  });
