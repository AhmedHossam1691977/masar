import { Notification } from "../../database/models/index.js";

const normalizeNullableText = (value) => (value === "" ? null : value);

export const notifyUser = async (userId, { title, body = null, type = null, payload = null, data = null } = {}, options = {}) => {
  if (!userId) {
    return null;
  }

  const notification = await Notification.create(
    {
      userId,
      title,
      body: normalizeNullableText(body),
      type: normalizeNullableText(type),
      data: payload ?? data ?? null,
    },
    {
      transaction: options.transaction,
    }
  );

  if (options.io) {
    const room = `user:${userId}`;

    options.io.to(room).emit("new_notification", notification);

    if (options.eventName && options.eventName !== "new_notification") {
      options.io.to(room).emit(options.eventName, notification);
    }
  }

  return notification;
};

export default notifyUser;
