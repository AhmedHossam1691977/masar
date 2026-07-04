import { logActivity } from "../services/audit.service.js";
import {
  buildDelegateLocationPayload,
  emitDelegateLocation,
  getDelegateForTracking,
  getTrackingRoomsForUser,
  isTrackableDelegate,
  saveDelegateLocation,
} from "../services/tracking.service.js";
import { AppError } from "../utils/appError.js";

const createSocketError = (error) => ({
  message: error?.message || "Socket operation failed",
  statusCode: error?.statusCode || 500,
});

const createSocketAuditRequest = (socket) => ({
  user: socket.user,
  headers: socket.handshake?.headers || {},
  ip: socket.handshake?.address || null,
});

const validateCoordinate = (value, min, max, fieldName) => {
  const numberValue = Number(value);

  if (!Number.isFinite(numberValue) || numberValue < min || numberValue > max) {
    throw new AppError(`${fieldName} must be between ${min} and ${max}`, 400);
  }

  return numberValue;
};

const validateBatteryLevel = (value) => {
  if (value === null || value === undefined) {
    return null;
  }

  const numberValue = Number(value);

  if (!Number.isInteger(numberValue) || numberValue < 0 || numberValue > 100) {
    throw new AppError("batteryLevel must be an integer between 0 and 100", 400);
  }

  return numberValue;
};

const buildLocationPayload = (payload = {}) => ({
  latitude: validateCoordinate(payload.latitude, -90, 90, "latitude"),
  longitude: validateCoordinate(payload.longitude, -180, 180, "longitude"),
  accuracy: payload.accuracy ?? null,
  speed: payload.speed ?? null,
  batteryLevel: validateBatteryLevel(payload.batteryLevel),
  recordedAt: payload.recordedAt ?? new Date(),
});

export const registerTrackingSocket = (io) => {
  io.on("connection", async (socket) => {
    try {
      const rooms = await getTrackingRoomsForUser(socket.user.id);
      rooms.forEach((room) => socket.join(room));
    } catch (error) {
      socket.emit("tracking_error", createSocketError(error));
    }

    socket.on("delegate_location_update", async (payload = {}, callback) => {
      try {
        const delegate = await getDelegateForTracking(socket.user.id);

        if (!delegate || !isTrackableDelegate(delegate)) {
          throw new AppError("Only reps and delegates can submit tracking locations", 403);
        }

        const location = await saveDelegateLocation(socket.user.id, buildLocationPayload(payload));
        const eventPayload = (await emitDelegateLocation(io, location, delegate)) || buildDelegateLocationPayload(location, delegate);

        await logActivity(
          createSocketAuditRequest(socket),
          {
            action: "location_ping",
            module: "tracking",
            targetType: "delegate_location",
            targetId: location.id,
            newValue: {
              locationId: location.id,
              delegateId: socket.user.id,
              recordedAt: location.recordedAt,
            },
          },
          { audit: false }
        );

        callback?.({
          success: true,
          data: eventPayload,
        });
      } catch (error) {
        const socketError = createSocketError(error);
        callback?.({
          success: false,
          error: socketError,
        });
      }
    });
  });
};

export default registerTrackingSocket;
