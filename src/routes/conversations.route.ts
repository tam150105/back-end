import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { 
  createConversation, 
  listConversations, 
  listMessages, 
  createMessage, 
  getOpponentInfo,
  editMessage,
  deleteMessage,
  revokeMessage,
  addReaction,
  removeReaction,
  pinMessage,
  unpinMessage,
  starMessage,
  searchMessages,
  markAsRead,
  addMembers,
  removeMember,
  updateGroupInfo,
  makeAdmin,
  removeAdmin,
  leaveGroup,
  getUnreadCount
} from "../controllers/conversations.controller";

const router = Router();
router.use(authMiddleware);

// Conversation routes
router.post("/", createConversation);
router.get("/", listConversations);

// Message search (must be before :id routes)
router.get("/messages/search", searchMessages);

// Message action routes (must be before :id routes)
router.patch("/messages/:id", editMessage);
router.delete("/messages/:id", deleteMessage);
router.patch("/messages/:id/revoke", revokeMessage);
router.post("/messages/:id/reactions", addReaction);
router.delete("/messages/:id/reactions/:emoji", removeReaction);
router.post("/messages/:id/pin", pinMessage);
router.delete("/messages/:id/pin", unpinMessage);
router.post("/messages/:id/star", starMessage);

// Conversation-specific routes
router.get("/:id/opponent", getOpponentInfo);
router.get("/:id/unread", getUnreadCount);
router.get("/:id/messages", listMessages);
router.post("/:id/messages", createMessage);
router.patch("/:id", updateGroupInfo);
router.post("/:id/read", markAsRead);
router.post("/:id/leave", leaveGroup);

// Group management routes
router.post("/:id/members", addMembers);
router.delete("/:id/members/:userId", removeMember);
router.post("/:id/admins/:userId", makeAdmin);
router.delete("/:id/admins/:userId", removeAdmin);

export default router;