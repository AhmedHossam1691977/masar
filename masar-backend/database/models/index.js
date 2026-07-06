import User from "./user.model.js";
import Role from "./role.model.js";
import Permission from "./Permission.js";
import RolePermission from "./RolePermission.js";
import Branch from "./Branch.js";
import BranchUser, { BRANCH_USER_RELATION_TYPES } from "./BranchUser.js";
import SupervisorDelegate from "./SupervisorDelegate.js";
import Task from "./Task.js";
import TaskUpdate from "./TaskUpdate.js";
import TaskComment from "./TaskComment.js";
import Chat from "./Chat.js";
import ChatMessage from "./ChatMessage.js";
import Message from "./Message.js";
import Vehicle from "./Vehicle.js";
import VehicleAssignment from "./VehicleAssignment.js";
import Asset from "./Asset.js";
import AssetAssignment from "./AssetAssignment.js";
import Custody from "./Custody.js";
import DelegateLocation from "./DelegateLocation.js";
import RepLocation from "./RepLocation.js";
import Route from "./Route.js";
import RoutePoint from "./RoutePoint.js";
import VehicleCheck from "./VehicleCheck.js";
import VehicleStatusLog from "./VehicleStatusLog.js";
import VehicleHandover from "./VehicleHandover.js";
import FuelLog from "./FuelLog.js";
import DeliveryOrder from "./DeliveryOrder.js";
import OrderStatusLog from "./OrderStatusLog.js";
import Notification from "./Notification.js";
import AuditLog from "./AuditLog.js";
import ActivityLog from "./ActivityLog.js";
import Organization from "./Organization.js";

const applyAssociations = () => {
  Organization.hasMany(Branch, { foreignKey: "organizationId", as: "branches" });
  Branch.belongsTo(Organization, { foreignKey: "organizationId", as: "organization" });

  Role.hasMany(User, { foreignKey: "roleId", as: "users" });
  User.belongsTo(Role, { foreignKey: "roleId", as: "roleDetails" });

  Role.belongsToMany(Permission, {
    through: RolePermission,
    foreignKey: "roleId",
    otherKey: "permissionId",
    as: "permissions",
  });
  Permission.belongsToMany(Role, {
    through: RolePermission,
    foreignKey: "permissionId",
    otherKey: "roleId",
    as: "roles",
  });
  RolePermission.belongsTo(Role, { foreignKey: "roleId", as: "role" });
  RolePermission.belongsTo(Permission, { foreignKey: "permissionId", as: "permission" });

  Branch.belongsToMany(User, {
    through: {
      model: BranchUser,
      scope: {
        relationType: BRANCH_USER_RELATION_TYPES.MEMBER,
      },
    },
    foreignKey: "branchId",
    otherKey: "userId",
    as: "users",
  });
  User.belongsToMany(Branch, {
    through: {
      model: BranchUser,
      scope: {
        relationType: BRANCH_USER_RELATION_TYPES.MEMBER,
      },
    },
    foreignKey: "userId",
    otherKey: "branchId",
    as: "branches",
  });
  Branch.belongsToMany(User, {
    through: {
      model: BranchUser,
      scope: {
        relationType: BRANCH_USER_RELATION_TYPES.SUPERVISOR,
      },
    },
    foreignKey: "branchId",
    otherKey: "userId",
    as: "supervisors",
  });
  User.belongsToMany(Branch, {
    through: {
      model: BranchUser,
      scope: {
        relationType: BRANCH_USER_RELATION_TYPES.SUPERVISOR,
      },
    },
    foreignKey: "userId",
    otherKey: "branchId",
    as: "supervisedBranches",
  });
  BranchUser.belongsTo(Branch, { foreignKey: "branchId", as: "branch" });
  BranchUser.belongsTo(User, { foreignKey: "userId", as: "user" });
  Branch.belongsTo(User, { foreignKey: "supervisorId", as: "primarySupervisor", constraints: false });
  User.hasMany(Branch, { foreignKey: "supervisorId", as: "primarySupervisedBranches", constraints: false });
  Branch.hasMany(User, { foreignKey: "branchId", as: "directUsers" });
  User.belongsTo(Branch, { foreignKey: "branchId", as: "directBranch" });

  User.belongsToMany(User, {
    through: SupervisorDelegate,
    as: "delegates",
    foreignKey: "supervisorId",
    otherKey: "delegateId",
  });
  User.belongsToMany(User, {
    through: SupervisorDelegate,
    as: "supervisors",
    foreignKey: "delegateId",
    otherKey: "supervisorId",
  });
  SupervisorDelegate.belongsTo(User, { foreignKey: "supervisorId", as: "supervisor" });
  SupervisorDelegate.belongsTo(User, { foreignKey: "delegateId", as: "delegate" });

  User.hasMany(Task, { foreignKey: "assignedById", as: "assignedTasks" });
  User.hasMany(Task, { foreignKey: "assignedToId", as: "receivedTasks" });
  Task.belongsTo(User, { foreignKey: "assignedById", as: "assignedBy" });
  Task.belongsTo(User, { foreignKey: "assignedToId", as: "assignedTo" });
  Branch.hasMany(Task, { foreignKey: "branchId", as: "tasks" });
  Task.belongsTo(Branch, { foreignKey: "branchId", as: "branch" });
  Task.hasMany(TaskUpdate, { foreignKey: "taskId", as: "updates" });
  TaskUpdate.belongsTo(Task, { foreignKey: "taskId", as: "task" });
  TaskUpdate.belongsTo(User, { foreignKey: "userId", as: "user" });
  Task.hasMany(TaskComment, { foreignKey: "taskId", as: "comments" });
  TaskComment.belongsTo(Task, { foreignKey: "taskId", as: "task" });
  TaskComment.belongsTo(User, { foreignKey: "userId", as: "user" });

  User.hasMany(Chat, { foreignKey: "supervisorId", as: "supervisorChats" });
  User.hasMany(Chat, { foreignKey: "delegateId", as: "delegateChats" });
  Chat.belongsTo(User, { foreignKey: "supervisorId", as: "supervisor" });
  Chat.belongsTo(User, { foreignKey: "delegateId", as: "delegate" });
  Chat.hasMany(ChatMessage, { foreignKey: "chatId", as: "messages" });
  ChatMessage.belongsTo(Chat, { foreignKey: "chatId", as: "chat" });
  ChatMessage.belongsTo(User, { foreignKey: "senderId", as: "sender" });
  Branch.hasMany(Message, { foreignKey: "branchId", as: "directMessages" });
  Message.belongsTo(Branch, { foreignKey: "branchId", as: "branch" });
  User.hasMany(Message, { foreignKey: "senderId", as: "sentMessages" });
  User.hasMany(Message, { foreignKey: "receiverId", as: "receivedMessages" });
  Message.belongsTo(User, { foreignKey: "senderId", as: "sender" });
  Message.belongsTo(User, { foreignKey: "receiverId", as: "receiver" });

  Branch.hasMany(Vehicle, { foreignKey: "branchId", as: "vehicles" });
  Vehicle.belongsTo(Branch, { foreignKey: "branchId", as: "branch" });
  Vehicle.hasMany(VehicleAssignment, { foreignKey: "vehicleId", as: "assignments" });
  VehicleAssignment.belongsTo(Vehicle, { foreignKey: "vehicleId", as: "vehicle" });
  User.hasMany(VehicleAssignment, { foreignKey: "delegateId", as: "vehicleAssignments" });
  VehicleAssignment.belongsTo(User, { foreignKey: "delegateId", as: "delegate" });
  VehicleAssignment.belongsTo(User, { foreignKey: "assignedById", as: "assignedBy" });

  Branch.hasMany(Asset, { foreignKey: "branchId", as: "assets" });
  Asset.belongsTo(Branch, { foreignKey: "branchId", as: "branch" });
  Asset.hasMany(AssetAssignment, { foreignKey: "assetId", as: "assignments" });
  AssetAssignment.belongsTo(Asset, { foreignKey: "assetId", as: "asset" });
  User.hasMany(AssetAssignment, { foreignKey: "userId", as: "assetAssignments" });
  AssetAssignment.belongsTo(User, { foreignKey: "userId", as: "user" });
  AssetAssignment.belongsTo(User, { foreignKey: "assignedById", as: "assignedBy" });
  User.hasMany(Custody, { foreignKey: "custodianId", as: "custodies" });
  User.hasMany(Custody, { foreignKey: "assignedBy", as: "assignedCustodies" });
  Custody.belongsTo(User, { foreignKey: "custodianId", as: "custodian" });
  Custody.belongsTo(User, { foreignKey: "assignedBy", as: "assigner" });
  Custody.hasMany(VehicleHandover, { foreignKey: "custodyId", as: "vehicleHandovers" });

  User.hasMany(RepLocation, { foreignKey: "userId", as: "repLocations" });
  RepLocation.belongsTo(User, { foreignKey: "userId", as: "user" });
  User.hasMany(DelegateLocation, { foreignKey: "delegateId", as: "locations" });
  DelegateLocation.belongsTo(User, { foreignKey: "delegateId", as: "delegate" });

  User.hasMany(Route, { foreignKey: "delegateId", as: "routes" });
  Route.belongsTo(User, { foreignKey: "delegateId", as: "delegate" });
  User.hasMany(Route, { foreignKey: "userId", as: "repRoutes" });
  Route.belongsTo(User, { foreignKey: "userId", as: "user" });
  Vehicle.hasMany(Route, { foreignKey: "vehicleId", as: "routes" });
  Route.belongsTo(Vehicle, { foreignKey: "vehicleId", as: "vehicle" });
  Task.hasMany(Route, { foreignKey: "taskId", as: "routes" });
  Route.belongsTo(Task, { foreignKey: "taskId", as: "task" });
  Route.hasMany(RoutePoint, { foreignKey: "routeId", as: "points" });
  RoutePoint.belongsTo(Route, { foreignKey: "routeId", as: "route" });

  Vehicle.hasMany(FuelLog, { foreignKey: "vehicleId", as: "fuelLogs" });
  FuelLog.belongsTo(Vehicle, { foreignKey: "vehicleId", as: "vehicle" });
  User.hasMany(FuelLog, { foreignKey: "delegateId", as: "fuelLogs" });
  FuelLog.belongsTo(User, { foreignKey: "delegateId", as: "delegate" });
  User.hasMany(FuelLog, { foreignKey: "userId", as: "submittedFuelLogs" });
  FuelLog.belongsTo(User, { foreignKey: "userId", as: "user" });
  FuelLog.belongsTo(User, { foreignKey: "approvedBy", as: "approver" });

  Vehicle.hasMany(VehicleCheck, { foreignKey: "vehicleId", as: "checks" });
  VehicleCheck.belongsTo(Vehicle, { foreignKey: "vehicleId", as: "vehicle" });
  VehicleCheck.belongsTo(User, { foreignKey: "checkedById", as: "checkedBy" });
  Vehicle.hasMany(VehicleStatusLog, { foreignKey: "vehicleId", as: "statusLogs" });
  VehicleStatusLog.belongsTo(Vehicle, { foreignKey: "vehicleId", as: "vehicle" });
  User.hasMany(VehicleStatusLog, { foreignKey: "reportedBy", as: "reportedVehicleStatuses" });
  VehicleStatusLog.belongsTo(User, { foreignKey: "reportedBy", as: "reporter" });
  Vehicle.hasMany(VehicleHandover, { foreignKey: "vehicleId", as: "handovers" });
  VehicleHandover.belongsTo(Vehicle, { foreignKey: "vehicleId", as: "vehicle" });
  VehicleHandover.belongsTo(Custody, { foreignKey: "custodyId", as: "custody" });
  User.hasMany(VehicleHandover, { foreignKey: "handedOverById", as: "givenVehicleHandovers" });
  User.hasMany(VehicleHandover, { foreignKey: "custodianId", as: "receivedVehicleHandovers" });
  VehicleHandover.belongsTo(User, { foreignKey: "handedOverById", as: "handedOverBy" });
  VehicleHandover.belongsTo(User, { foreignKey: "custodianId", as: "custodian" });

  User.hasMany(DeliveryOrder, { foreignKey: "delegateId", as: "deliveryOrders" });
  DeliveryOrder.belongsTo(User, { foreignKey: "delegateId", as: "delegate" });
  DeliveryOrder.hasMany(OrderStatusLog, { foreignKey: "orderId", as: "statusLogs" });
  OrderStatusLog.belongsTo(DeliveryOrder, { foreignKey: "orderId", as: "order" });
  OrderStatusLog.belongsTo(User, { foreignKey: "userId", as: "user" });

  User.hasMany(Notification, { foreignKey: "userId", as: "notifications" });
  Notification.belongsTo(User, { foreignKey: "userId", as: "user" });

  User.hasMany(AuditLog, { foreignKey: "actorId", as: "auditLogs" });
  AuditLog.belongsTo(User, { foreignKey: "actorId", as: "actor" });
  User.hasMany(ActivityLog, { foreignKey: "userId", as: "activityLogs" });
  ActivityLog.belongsTo(User, { foreignKey: "userId", as: "user" });
};

applyAssociations();

export {
  User,
  Role,
  Permission,
  RolePermission,
  Branch,
  BranchUser,
  SupervisorDelegate,
  Task,
  TaskUpdate,
  TaskComment,
  Chat,
  ChatMessage,
  Message,
  Vehicle,
  VehicleAssignment,
  Asset,
  AssetAssignment,
  Custody,
  DelegateLocation,
  RepLocation,
  Route,
  RoutePoint,
  VehicleCheck,
  VehicleStatusLog,
  VehicleHandover,
  FuelLog,
  DeliveryOrder,
  OrderStatusLog,
  Notification,
  AuditLog,
  ActivityLog,
  Organization,
};
