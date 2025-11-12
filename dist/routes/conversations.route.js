"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const conversations_controller_1 = require("../controllers/conversations.controller");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authMiddleware);
// Conversation routes
router.post("/", conversations_controller_1.createConversation);
router.get("/", conversations_controller_1.listConversations);
// Message search (must be before :id routes)
router.get("/messages/search", conversations_controller_1.searchMessages);
// Message action routes (must be before :id routes)
router.patch("/messages/:id", conversations_controller_1.editMessage);
router.delete("/messages/:id", conversations_controller_1.deleteMessage);
router.patch("/messages/:id/revoke", conversations_controller_1.revokeMessage);
router.post("/messages/:id/reactions", conversations_controller_1.addReaction);
router.delete("/messages/:id/reactions/:emoji", conversations_controller_1.removeReaction);
router.post("/messages/:id/pin", conversations_controller_1.pinMessage);
router.delete("/messages/:id/pin", conversations_controller_1.unpinMessage);
router.post("/messages/:id/star", conversations_controller_1.starMessage);
// Conversation-specific routes
router.get("/:id/opponent", conversations_controller_1.getOpponentInfo);
router.get("/:id/unread", conversations_controller_1.getUnreadCount);
router.get("/:id/messages", conversations_controller_1.listMessages);
router.post("/:id/messages", conversations_controller_1.createMessage);
router.patch("/:id", conversations_controller_1.updateGroupInfo);
router.post("/:id/read", conversations_controller_1.markAsRead);
router.post("/:id/leave", conversations_controller_1.leaveGroup);
// Group management routes
router.post("/:id/members", conversations_controller_1.addMembers);
router.delete("/:id/members/:userId", conversations_controller_1.removeMember);
router.post("/:id/admins/:userId", conversations_controller_1.makeAdmin);
router.delete("/:id/admins/:userId", conversations_controller_1.removeAdmin);
exports.default = router;
//# sourceMappingURL=conversations.route.js.map