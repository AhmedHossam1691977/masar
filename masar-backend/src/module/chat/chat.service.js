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
  const delegate = await User.findByPk(delegateId, {
    attributes: ["id", "branchId"],
  });

  if (!delegate) {
    throw new AppError("Delegate user not found", 404);
  }

  if (!delegate.branchId) {
    throw new AppError("Delegate must belong to a branch before creating a supervisor chat", 400);
  }

  const supervisor = await User.findByPk(supervisorId, {
    attributes: ["id", "name", "email", "phone", "profileImage"],
    include: [{ model: Role, as: "roleDetails", required: false }],
  });

  if (!supervisor) {
    throw new AppError("Supervisor user not found", 404);
  }

  const branch = await Branch.findByPk(delegate.branchId, {
    include: [
      {
        model: User,
        as: "supervisors",
        required: false,
        where: { id: supervisorId },
        through: { attributes: ["relationType"] },
      },
    ],
  });

  if (!branch) {
    throw new AppError("Branch not found", 404);
  }

  if (!branch.supervisors?.length) {
    throw new AppError("Selected supervisor is not assigned to the delegate's branch", 400);
  }

  return { branch, delegate, supervisor };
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
