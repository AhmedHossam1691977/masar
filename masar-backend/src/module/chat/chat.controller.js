import { Op } from "sequelize";
import { Chat, ChatMessage, Message, User } from "../../../database/models/index.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";
import {
  assertChatParticipant,
  assertSupervisorAssignedToDelegateBranch,
  chatInclude,
  createChatMessageRecord,
  createDirectMessageRecord,
  directMessageInclude,
  emitMessagesReadEvent,
  emitNewMessageEvent,
  getChatById,
  logMessagesReadActivity,
  logMessageSentActivity,
  markChatMessagesAsReadRecord,
  markDirectMessageReadRecord,
  notifyMessageReceiver,
  userPreviewAttributes,
} from "./chat.service.js";

export const getOrCreateChat = async (req, res, next) => {
  try {
    await assertSupervisorAssignedToDelegateBranch({
      supervisorId: req.body.supervisorId,
      delegateId: req.body.delegateId,
    });

    const [chat, created] = await Chat.findOrCreate({
      where: {
        supervisorId: req.body.supervisorId,
        delegateId: req.body.delegateId,
      },
      defaults: {
        supervisorId: req.body.supervisorId,
        delegateId: req.body.delegateId,
        isActive: true,
      },
    });

    const chatWithUsers = await Chat.findByPk(chat.id, {
      include: chatInclude,
    });

    return res.status(created ? 201 : 200).json({
      meta: { status: created ? 201 : 200, success: true },
      data: { chat: chatWithUsers },
    });
  } catch (error) {
    return next(error);
  }
};

export const conversations = async (req, res, next) => {
  try {
    const chats = await Chat.findAll({
      where: {
        [Op.or]: [{ supervisorId: req.user.id }, { delegateId: req.user.id }],
      },
      include: chatInclude,
      order: [
        ["lastMessageAt", "DESC"],
        ["updatedAt", "DESC"],
      ],
    });

    const conversationsWithMeta = await Promise.all(
      chats.map(async (chat) => {
        const [latestMessage, unreadCount] = await Promise.all([
          ChatMessage.findOne({
            where: { chatId: chat.id },
            order: [["createdAt", "DESC"]],
            include: [{ model: User, as: "sender", required: false, attributes: userPreviewAttributes }],
          }),
          ChatMessage.count({
            where: {
              chatId: chat.id,
              senderId: { [Op.ne]: req.user.id },
              readAt: null,
            },
          }),
        ]);

        return {
          ...chat.toJSON(),
          latestMessage,
          unreadCount,
        };
      })
    );

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        length: conversationsWithMeta.length,
        conversations: conversationsWithMeta,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const chatMessages = async (req, res, next) => {
  try {
    const chat = await getChatById(req.params.id);
    assertChatParticipant(chat, req.user.id);

    const apiFeatures = new ApiFeatures(req.query, ChatMessage).fields().filter().sort().pagination();

    apiFeatures.queryOptions.where.chatId = chat.id;

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["createdAt", "DESC"]];
    }

    const { count, rows: messages } = await ChatMessage.findAndCountAll({
      ...apiFeatures.getOptions(),
      include: [{ model: User, as: "sender", required: false, attributes: userPreviewAttributes }],
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        chat,
        length: messages.length,
        messages,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const sendChatMessage = async (req, res, next) => {
  try {
    const payload = await createChatMessageRecord({
      chatId: req.params.id,
      senderId: req.user.id,
      message: req.body.message,
      attachmentUrl: req.body.attachmentUrl,
    });
    const io = req.app.get("io");
    emitNewMessageEvent(io, payload);
    await notifyMessageReceiver(io, payload);
    await logMessageSentActivity(req, payload);

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Chat message sent successfully",
      data: { message: payload.message },
    });
  } catch (error) {
    return next(error);
  }
};

export const markChatMessagesRead = async (req, res, next) => {
  try {
    const payload = await markChatMessagesAsReadRecord({
      chatId: req.params.id,
      readerId: req.user.id,
      messageIds: req.body.messageIds,
    });
    emitMessagesReadEvent(req.app.get("io"), payload);
    await logMessagesReadActivity(req, payload);

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { updatedCount: payload.updatedCount },
    });
  } catch (error) {
    return next(error);
  }
};

export const directMessages = async (req, res, next) => {
  try {
    const apiFeatures = new ApiFeatures(req.query, Message).fields().filter().sort().pagination();

    apiFeatures.queryOptions.where = {
      ...apiFeatures.queryOptions.where,
      [Op.or]: [
        {
          senderId: req.query.senderId,
          receiverId: req.query.receiverId,
        },
        {
          senderId: req.query.receiverId,
          receiverId: req.query.senderId,
        },
      ],
    };

    if (req.query.branchId) {
      apiFeatures.queryOptions.where.branchId = req.query.branchId;
    }

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["sentAt", "DESC"]];
    }

    const { count, rows: messages } = await Message.findAndCountAll({
      ...apiFeatures.getOptions(),
      include: directMessageInclude,
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: messages.length,
        messages,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const sendDirectMessage = async (req, res, next) => {
  try {
    const payload = await createDirectMessageRecord({
      branchId: req.body.branchId ?? null,
      senderId: req.user.id,
      receiverId: req.body.receiverId,
      body: req.body.body,
      attachment: req.body.attachment,
    });
    const io = req.app.get("io");
    emitNewMessageEvent(io, payload);
    await notifyMessageReceiver(io, payload);
    await logMessageSentActivity(req, payload);

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Direct message sent successfully",
      data: { message: payload.message },
    });
  } catch (error) {
    return next(error);
  }
};

export const markDirectMessageRead = async (req, res, next) => {
  try {
    const payload = await markDirectMessageReadRecord({
      messageId: req.params.id,
      readerId: req.user.id,
    });
    emitMessagesReadEvent(req.app.get("io"), payload);
    await logMessagesReadActivity(req, payload);

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { message: payload.message },
    });
  } catch (error) {
    return next(error);
  }
};
