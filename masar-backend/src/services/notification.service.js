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

  options.io?.to(`user:${userId}`).emit("new_notification", notification);

  return notification;
};

export default notifyUser;
