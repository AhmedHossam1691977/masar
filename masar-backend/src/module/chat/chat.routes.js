import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validationMiddleware } from "../../middleware/validation.js";
import {
  chatMessages,
  conversations,
  directMessages,
  getOrCreateChat,
  markChatMessagesRead,
  markDirectMessageRead,
  sendChatMessage,
  sendDirectMessage,
  getEligibleUsers,
} from "./chat.controller.js";
import {
  chatIdSchema,
  directMessageIdSchema,
  directMessageThreadSchema,
  getOrCreateChatSchema,
  markChatMessagesReadSchema,
  sendChatMessageSchema,
  sendDirectMessageSchema,
} from "./chat.validation.js";

const router = Router();

router.get("/eligible-users", authenticate, authorize("chat.send"), getEligibleUsers);
// Judgment call: chat.send is the only seeded chat permission, so it also gates chat discovery and retrieval.
router.post("/", authenticate, authorize("chat.send"), validationMiddleware.validate(getOrCreateChatSchema), getOrCreateChat);
router.get("/conversations", authenticate, authorize("chat.send"), conversations);
// Judgment call: direct messages reuse chat.send because Message is a separate model but still represents messaging behavior.
router.get("/direct/messages", authenticate, authorize("chat.send"), validationMiddleware.validate(directMessageThreadSchema), directMessages);
router.post("/direct/messages", authenticate, authorize("chat.send"), validationMiddleware.validate(sendDirectMessageSchema), sendDirectMessage);
// Judgment call: direct messages reuse chat.send because Message is a separate model but still represents messaging behavior.
router.patch("/direct/messages/:id/read", authenticate, authorize("chat.send"), validationMiddleware.validate(directMessageIdSchema), markDirectMessageRead);
// Judgment call: chat.send is the only seeded chat permission, so it also gates message listing.
router.get("/:id/messages", authenticate, authorize("chat.send"), validationMiddleware.validate(chatIdSchema), chatMessages);
router.post("/:id/messages", authenticate, authorize("chat.send"), validationMiddleware.validate(sendChatMessageSchema), sendChatMessage);
// Judgment call: chat.send is the only seeded chat permission, so it also gates read acknowledgements.
router.patch("/:id/read", authenticate, authorize("chat.send"), validationMiddleware.validate(markChatMessagesReadSchema), markChatMessagesRead);

export default router;
