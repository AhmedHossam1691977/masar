import { AppError } from "../utils/appError.js";
import { resolveAuthenticatedUserFromToken } from "../utils/authSession.js";
import {
  assertChatParticipant,
  createChatMessageRecord,
  createDirectMessageRecord,
  emitMessagesReadEvent,
  emitNewMessageEvent,
  getChatById,
  logMessagesReadActivity,
  logMessageSentActivity,
  markChatMessagesAsReadRecord,
  markDirectMessageReadRecord,
  notifyMessageReceiver,
} from "../module/chat/chat.service.js";

const createSocketError = (error) => ({
  message: error?.message || "Socket operation failed",
  statusCode: error?.statusCode || 500,
});

const getSocketToken = (socket) => socket.handshake?.auth?.token || null;

const createSocketAuditRequest = (socket) => ({
  user: socket.user,
  headers: socket.handshake?.headers || {},
  ip: socket.handshake?.address || null,
});

const authenticateSocket = async (socket, next) => {
  try {
    const token = getSocketToken(socket);
    const user = await resolveAuthenticatedUserFromToken(token);
    socket.user = user;
    socket.join(`user:${user.id}`);
    return next();
  } catch (error) {
    return next(new Error(createSocketError(error).message));
  }
};

export const registerChatSocket = (io) => {
  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    socket.on("join_chat", async (payload = {}, callback) => {
      try {
        const chat = await getChatById(payload.chatId);
        assertChatParticipant(chat, socket.user.id);
        socket.join(`chat:${chat.id}`);

        callback?.({
          success: true,
          chatId: chat.id,
        });
      } catch (error) {
        const socketError = createSocketError(error);
        callback?.({
          success: false,
          error: socketError,
        });
      }
    });

    socket.on("send_message", async (payload = {}, callback) => {
      try {
        let eventPayload = null;

        if (payload.chatId) {
          eventPayload = await createChatMessageRecord({
            chatId: payload.chatId,
            senderId: socket.user.id,
            message: payload.body,
            attachmentUrl: payload.attachmentUrl,
          });
        } else if (payload.receiverId) {
          eventPayload = await createDirectMessageRecord({
            senderId: socket.user.id,
            receiverId: payload.receiverId,
            body: payload.body,
            attachment: payload.attachment,
            branchId: payload.branchId ?? null,
          });
        } else {
          throw new AppError("chatId or receiverId is required", 400);
        }

        emitNewMessageEvent(io, eventPayload);
        await notifyMessageReceiver(io, eventPayload);
        await logMessageSentActivity(createSocketAuditRequest(socket), eventPayload);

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

    socket.on("mark_read", async (payload = {}, callback) => {
      try {
        let eventPayload = null;

        if (payload.chatId) {
          const chat = await getChatById(payload.chatId);
          assertChatParticipant(chat, socket.user.id);

          eventPayload = await markChatMessagesAsReadRecord({
            chatId: payload.chatId,
            readerId: socket.user.id,
            messageIds: payload.messageIds,
          });
        } else if (payload.messageId) {
          eventPayload = await markDirectMessageReadRecord({
            messageId: payload.messageId,
            readerId: socket.user.id,
          });
        } else {
          throw new AppError("chatId or messageId is required", 400);
        }

        emitMessagesReadEvent(io, eventPayload);
        await logMessagesReadActivity(createSocketAuditRequest(socket), eventPayload);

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

export default registerChatSocket;
