import { Op } from "sequelize";
import { Branch, Chat, ChatMessage, Message, Role, User } from "../../../database/models/index.js";
import { logActivity } from "../../services/audit.service.js";
import { notifyUser } from "../../services/notification.service.js";
import { AppError } from "../../utils/appError.js";

export const userPreviewAttributes = ["id", "name", "email", "phone", "profileImage"];

export const chatInclude = [
  { model: User, as: "supervisor", required: false, attributes: userPreviewAttributes },
  { model: User, as: "delegate", required: false, attributes: userPreviewAttributes },
];

export const directMessageInclude = [
  { model: Branch, as: "branch", required: false },
  { model: User, as: "sender", required: false, attributes: userPreviewAttributes },
  { model: User, as: "receiver", required: false, attributes: userPreviewAttributes },
];

const normalizeNullableText = (value) => (value === "" ? null : value);
const hasMeaningfulText = (value) => Boolean(String(value || "").trim());

export const getChatById = (chatId, options = {}) =>
  Chat.findByPk(chatId, {
    include: options.includeParticipants === false ? undefined : chatInclude,
  });

export const assertChatParticipant = (chat, userId) => {
  if (!chat) {
    throw new AppError("Chat not found", 404);
  }

  if (![String(chat.supervisorId), String(chat.delegateId)].includes(String(userId))) {
    throw new AppError("You are not allowed to access this chat", 403);
  }
};

export const assertSupervisorAssignedToDelegateBranch = async ({ supervisorId, delegateId }) => {
  const user1 = await User.findByPk(supervisorId, {
    attributes: ["id", "name", "email", "phone", "profileImage", "branchId"],
    include: [{ model: Role, as: "roleDetails", required: false }],
  });

  const user2 = await User.findByPk(delegateId, {
    attributes: ["id", "name", "email", "phone", "profileImage", "branchId"],
    include: [{ model: Role, as: "roleDetails", required: false }],
  });

  if (!user1 || !user2) {
    throw new AppError("One or both users not found", 404);
  }

  const cleanRole = (name) => String(name || "").toLowerCase().replace(/[\s_-]/g, "");
  const isSuperAdmin = (role) => {
    const name = cleanRole(role?.name);
    return name === "superadmin" || name === "admin";
  };
  const isSupervisor = (role) => {
    return cleanRole(role?.name) === "supervisor";
  };
  const isRepresentative = (role) => {
    const name = cleanRole(role?.name);
    return name === "representative" || name === "delegate" || name === "rep";
  };

  const r1 = user1.roleDetails;
  const r2 = user2.roleDetails;

  const isSA1 = isSuperAdmin(r1);
  const isSA2 = isSuperAdmin(r2);
  const isSV1 = isSupervisor(r1);
  const isSV2 = isSupervisor(r2);
  const isRP1 = isRepresentative(r1);
  const isRP2 = isRepresentative(r2);

  const isSAtoSV = (isSA1 && isSV2) || (isSA2 && isSV1);
  const isSVtoRP = (isSV1 && isRP2) || (isSV2 && isRP1);

  if (!isSAtoSV && !isSVtoRP) {
    throw new AppError("Chat is only allowed between Super Admin and Supervisor, or between Supervisor and Representative.", 400);
  }

  if (isSVtoRP) {
    const supervisor = isSV1 ? user1 : user2;
    const representative = isRP1 ? user1 : user2;

    const branchId = representative.branchId;
    if (!branchId) {
      throw new AppError("Representative must belong to a branch before starting a chat", 400);
    }

    const directMatch = supervisor.branchId === branchId;
    let relationMatch = false;

    if (!directMatch) {
      const branch = await Branch.findByPk(branchId, {
        include: [
          {
            model: User,
            as: "supervisors",
            where: { id: supervisor.id },
            required: true,
          },
        ],
      });
      if (branch) {
        relationMatch = true;
      }
    }

    if (!directMatch && !relationMatch) {
      throw new AppError("Supervisor is not assigned to the representative's branch", 400);
    }

    return { delegate: representative, supervisor };
  }

  return { supervisor: isSA1 ? user2 : user1, delegate: isSA1 ? user1 : user2 };
};

export const createChatMessageRecord = async ({ chatId, senderId, message, attachmentUrl = null }) => {
  if (!hasMeaningfulText(message)) {
    throw new AppError("Message body is required", 400);
  }

  const chat = await getChatById(chatId);
  assertChatParticipant(chat, senderId);

  const createdRow = await ChatMessage.create({
    chatId: chat.id,
    senderId,
    message,
    attachmentUrl: normalizeNullableText(attachmentUrl),
  });

  await chat.update({
    lastMessageAt: new Date(),
    isActive: true,
  });

  const createdMessage = await ChatMessage.findByPk(createdRow.id, {
    include: [{ model: User, as: "sender", required: false, attributes: userPreviewAttributes }],
  });

  return {
    type: "chat",
    chat,
    message: createdMessage,
  };
};

export const createDirectMessageRecord = async ({ senderId, receiverId, branchId = null, body = null, attachment = null }) => {
  if (String(senderId) === String(receiverId)) {
    throw new AppError("You cannot send a direct message to yourself", 400);
  }

  if (!hasMeaningfulText(body) && !normalizeNullableText(attachment)) {
    throw new AppError("Message body or attachment is required", 400);
  }

  const createdRow = await Message.create({
    branchId,
    senderId,
    receiverId,
    body: normalizeNullableText(body),
    attachment: normalizeNullableText(attachment),
  });

  const createdMessage = await Message.findByPk(createdRow.id, {
    include: directMessageInclude,
  });

  return {
    type: "direct",
    message: createdMessage,
  };
};

export const markChatMessagesAsReadRecord = async ({ chatId, readerId, messageIds = null }) => {
  const chat = await getChatById(chatId);
  assertChatParticipant(chat, readerId);

  const where = {
    chatId: chat.id,
    readAt: null,
    senderId: { [Op.ne]: readerId },
  };

  if (Array.isArray(messageIds) && messageIds.length > 0) {
    where.id = { [Op.in]: messageIds };
  }

  const [updatedCount] = await ChatMessage.update(
    {
      readAt: new Date(),
    },
    { where }
  );

  return {
    type: "chat",
    chat,
    updatedCount,
    messageIds: Array.isArray(messageIds) ? messageIds : [],
    readerId,
  };
};

export const markDirectMessageReadRecord = async ({ messageId, readerId }) => {
  const message = await Message.findByPk(messageId, {
    include: directMessageInclude,
  });

  if (!message) {
    throw new AppError("Direct message not found", 404);
  }

  if (![String(message.senderId), String(message.receiverId)].includes(String(readerId))) {
    throw new AppError("You are not allowed to access this direct message", 403);
  }

  await message.update({
    isRead: true,
  });

  return {
    type: "direct",
    message,
    readerId,
  };
};

export const emitNewMessageEvent = (io, payload) => {
  if (!io || !payload) {
    return;
  }

  if (payload.type === "chat") {
    io.to(`chat:${payload.chat.id}`).emit("new_message", payload);
    io.to(`user:${payload.chat.supervisorId}`).emit("new_message", payload);
    io.to(`user:${payload.chat.delegateId}`).emit("new_message", payload);
    return;
  }

  if (payload.type === "direct") {
    io.to(`user:${payload.message.receiverId}`).emit("new_message", payload);
    io.to(`user:${payload.message.senderId}`).emit("new_message", payload);
  }
};

export const notifyMessageReceiver = async (io, payload) => {
  if (!payload) {
    return null;
  }

  if (payload.type === "chat") {
    const receiverId =
      String(payload.message.senderId) === String(payload.chat.supervisorId) ? payload.chat.delegateId : payload.chat.supervisorId;

    return notifyUser(
      receiverId,
      {
        title: "New chat message",
        body: payload.message.message,
        type: "chat_message",
        payload: {
          chatId: payload.chat.id,
          messageId: payload.message.id,
          senderId: payload.message.senderId,
        },
      },
      { io }
    );
  }

  if (payload.type === "direct") {
    return notifyUser(
      payload.message.receiverId,
      {
        title: "New direct message",
        body: payload.message.body,
        type: "direct_message",
        payload: {
          messageId: payload.message.id,
          senderId: payload.message.senderId,
          branchId: payload.message.branchId,
        },
      },
      { io }
    );
  }

  return null;
};

export const logMessageSentActivity = (req, payload) => {
  if (!payload) {
    return null;
  }

  if (payload.type === "chat") {
    return logActivity(
      req,
      {
        action: "message_sent",
        module: "chat",
        targetType: "chat_message",
        targetId: payload.message.id,
        newValue: {
          type: "chat",
          chatId: payload.chat.id,
          messageId: payload.message.id,
          senderId: payload.message.senderId,
          supervisorId: payload.chat.supervisorId,
          delegateId: payload.chat.delegateId,
        },
      },
      { audit: false }
    );
  }

  if (payload.type === "direct") {
    return logActivity(
      req,
      {
        action: "message_sent",
        module: "chat",
        targetType: "direct_message",
        targetId: payload.message.id,
        newValue: {
          type: "direct",
          messageId: payload.message.id,
          senderId: payload.message.senderId,
          receiverId: payload.message.receiverId,
          branchId: payload.message.branchId,
        },
      },
      { audit: false }
    );
  }

  return null;
};

export const logMessagesReadActivity = (req, payload) => {
  if (!payload) {
    return null;
  }

  if (payload.type === "chat") {
    return logActivity(
      req,
      {
        action: "messages_read",
        module: "chat",
        targetType: "chat",
        targetId: payload.chat.id,
        newValue: {
          type: "chat",
          chatId: payload.chat.id,
          readerId: payload.readerId,
          updatedCount: payload.updatedCount,
          messageIds: payload.messageIds,
        },
      },
      { audit: false }
    );
  }

  if (payload.type === "direct") {
    return logActivity(
      req,
      {
        action: "message_read",
        module: "chat",
        targetType: "direct_message",
        targetId: payload.message.id,
        newValue: {
          type: "direct",
          messageId: payload.message.id,
          readerId: payload.readerId,
          senderId: payload.message.senderId,
          receiverId: payload.message.receiverId,
        },
      },
      { audit: false }
    );
  }

  return null;
};

export const emitMessagesReadEvent = (io, payload) => {
  if (!io || !payload) {
    return;
  }

  if (payload.type === "chat") {
    const eventPayload = {
      type: "chat",
      chatId: payload.chat.id,
      readerId: payload.readerId,
      updatedCount: payload.updatedCount,
      messageIds: payload.messageIds,
    };

    io.to(`chat:${payload.chat.id}`).emit("messages_read", eventPayload);
    io.to(`user:${payload.chat.supervisorId}`).emit("messages_read", eventPayload);
    io.to(`user:${payload.chat.delegateId}`).emit("messages_read", eventPayload);
    return;
  }

  if (payload.type === "direct") {
    const eventPayload = {
      type: "direct",
      messageId: payload.message.id,
      readerId: payload.readerId,
      senderId: payload.message.senderId,
      receiverId: payload.message.receiverId,
    };

    io.to(`user:${payload.message.senderId}`).emit("messages_read", eventPayload);
    io.to(`user:${payload.message.receiverId}`).emit("messages_read", eventPayload);
  }
};
