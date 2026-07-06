// Auth & User Types
export type UserRole = 'superadmin' | 'admin' | 'supervisor' | 'representative';

export interface User {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  nationalId?: string;
  profileImage?: string;
  roleId: number;
  role?: Role;
  branchId?: number;
  branch?: Branch;
  status: 'active' | 'inactive' | 'suspended';
  isActive: boolean;
  isBlocked: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface Role {
  id: number;
  name: string;
  slug: UserRole;
  description?: string;
  isSystem: boolean;
  isActive: boolean;
  permissions?: Permission[];
  createdAt: string;
  updatedAt: string;
}

export interface Permission {
  id: number;
  name: string;
  slug: string;
  description?: string;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Branch {
  id: number;
  name: string;
  code?: string;
  address?: string;
  phone?: string;
  email?: string;
  managerName?: string;
  notes?: string;
  latitude?: number;
  longitude?: number;
  organizationId?: number;
  organization?: Organization;
  status: 'active' | 'inactive';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  id: number;
  name: string;
  taxNumber?: string;
  commercialRegister?: string;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

// Auth Response
export interface LoginResponse {
  user: User;
  token: string;
}

export interface AuthMeResponse {
  user: User;
  permissions: string[];
}

// Task Types
export type TaskStatus = 'pending' | 'in_progress' | 'done' | 'completed' | 'cancelled';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: number;
  title: string;
  description?: string;
  assignedToId: number;
  assignedTo?: User;
  assignedById: number;
  assignedBy?: User;
  branchId?: number;
  branch?: Branch;
  status: TaskStatus;
  priority: TaskPriority;
  dueAt?: string;
  dueDate?: string;
  locationAddress?: string;
  latitude?: number;
  longitude?: number;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskComment {
  id: number;
  taskId: number;
  userId: number;
  user?: User;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskUpdate {
  id: number;
  taskId: number;
  userId: number;
  user?: User;
  action: string;
  details?: Record<string, any>;
  createdAt: string;
}

// Delivery Order Types
export type DeliveryOrderStatus = 'pending' | 'accepted' | 'in_progress' | 'delivered' | 'cancelled';

export interface OrderStatusLog {
  id: number;
  orderId: number;
  userId?: number | null;
  user?: User;
  status: DeliveryOrderStatus;
  note?: string | null;
  metadata?: Record<string, any> | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryOrder {
  id: number;
  keetaOrderId: string;
  delegateId: number;
  delegate?: User;
  status: DeliveryOrderStatus;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  dropoffAddress: string;
  dropoffLat: number;
  dropoffLng: number;
  assignedAt: string;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  notes?: string | null;
  totalDurationSeconds?: number | null;
  activeDeliverySeconds?: number | null;
  statusLogs?: OrderStatusLog[];
  createdAt: string;
  updatedAt: string;
}

// Vehicle Types
export interface Vehicle {
  id: number;
  registrationNumber: string;
  model?: string;
  brand?: string;
  year?: number;
  color?: string;
  fuelType?: string;
  engineCapacity?: string;
  chasisNumber?: string;
  branchId?: number;
  branch?: Branch;
  currentUserId?: number;
  currentUser?: User;
  status: 'available' | 'in_use' | 'maintenance' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface VehicleHandover {
  id: number;
  vehicleId: number;
  vehicle?: Vehicle;
  fromUserId: number;
  fromUser?: User;
  toUserId: number;
  toUser?: User;
  handoverTime: string;
  returnTime?: string;
  notes?: string;
  hasIssues: boolean;
  issueNotes?: string;
  createdAt: string;
  updatedAt: string;
}

// Fuel Types
export interface FuelLog {
  id: number;
  userId: number;
  user?: User;
  vehicleId?: number;
  vehicle?: Vehicle;
  liters: number;
  pricePerLiter: number;
  totalCost: number;
  fuelType?: string;
  odometer?: number;
  location?: string;
  latitude?: number;
  longitude?: number;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  approvedById?: number;
  approvedBy?: User;
  createdAt: string;
  updatedAt: string;
}

// Asset Types
export interface Asset {
  id: number;
  name: string;
  assetType?: string;
  serialNumber?: string;
  value?: number;
  condition?: string;
  assignedToId?: number;
  assignedTo?: User;
  branchId?: number;
  branch?: Branch;
  status: 'available' | 'assigned' | 'maintenance' | 'retired';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Tracking Types
export interface TrackingLocation {
  id: number;
  userId: number;
  user?: User;
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  address?: string;
  createdAt: string;
}

export interface RouteHistory {
  id: number;
  userId: number;
  user?: User;
  startLocation: string;
  startLatitude: number;
  startLongitude: number;
  endLocation?: string;
  endLatitude?: number;
  endLongitude?: number;
  distanceKm?: number;
  durationMinutes?: number;
  startTime: string;
  endTime?: string;
  createdAt: string;
}

// Chat Types
export interface ChatConversation {
  id: number;
  participantIds: number[];
  participants?: User[];
  lastMessage?: ChatMessage;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: number;
  conversationId: number;
  userId: number;
  user?: User;
  message: string;
  createdAt: string;
  updatedAt: string;
}

// Notification Types
export interface Notification {
  id: number;
  userId: number;
  user?: User;
  title: string;
  message: string;
  type: string;
  relatedId?: number;
  relatedType?: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

// Audit Types
export interface AuditLog {
  id: number;
  userId: number;
  user?: User;
  action: string;
  module: string;
  target?: string;
  targetId?: number;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

// API Response Envelope
export interface ApiResponse<T = any> {
  meta: {
    status: number;
    success: boolean;
    page?: number;
    limit?: number;
    totalItems?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPrevPage?: boolean;
  };
  message?: string;
  data?: T;
  error?: {
    message: string;
    context?: Record<string, any>;
  };
}

export interface ListResponse<T = any> {
  items: T[];
}

// Common Query Options
export interface ListQueryOptions {
  page?: number;
  limit?: number;
  sort?: string;
  fields?: string;
  keyword?: string;
}
