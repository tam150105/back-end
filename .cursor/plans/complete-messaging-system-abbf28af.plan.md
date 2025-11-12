<!-- abbf28af-b7ac-4284-b5bd-5686dc8e3f07 163ecc0d-e305-42d4-b425-9dedf5e898b8 -->
# Hoàn thiện hệ thống Messaging

## Phase 1: Backend - Models & Database Schema

### 1.1 Cập nhật Message Model

- Thêm fields: `replyTo`, `reactions`, `isPinned`, `isStarred`, `isEdited`, `deletedAt`
- Thêm `readBy` với timestamps để track read receipts
- Index cho tìm kiếm và performance

**File:** `src/models/message.model.ts`

### 1.2 Cập nhật Conversation Model

- Thêm `unreadCount` per member (Map<userId, number>)
- Thêm `typingUsers` (array)
- Thêm `admins` cho group chat
- Thêm `groupAvatar`, `groupSettings`
- Thêm `pinnedMessages` (array of message IDs)

**File:** `src/models/conversation.model.ts`

### 1.3 Cập nhật User Model

- Thêm `onlineStatus`: online/offline/away
- Thêm `lastSeen`: timestamp
- Thêm `statusMessage`: custom status text
- Index cho search optimization

**File:** `src/models/user.model.ts`

### 1.4 Tạo Reaction Model (optional - có thể embed trong Message)

```typescript
{
  messageId: ObjectId,
  userId: ObjectId,
  emoji: string,
  createdAt: Date
}
```

**File:** `src/models/reaction.model.ts` (new)

## Phase 2: Backend - Controllers & Routes

### 2.1 Message Controller - Thêm Actions

- `editMessage(messageId, newText)` - PATCH `/messages/:id`
- `deleteMessage(messageId)` - DELETE `/messages/:id` (soft delete)
- `addReaction(messageId, emoji)` - POST `/messages/:id/reactions`
- `removeReaction(messageId, emoji)` - DELETE `/messages/:id/reactions/:emoji`
- `pinMessage(messageId)` - POST `/messages/:id/pin`
- `unpinMessage(messageId)` - DELETE `/messages/:id/pin`
- `starMessage(messageId)` - POST `/messages/:id/star`
- `searchMessages(query, conversationId)` - GET `/messages/search`
- `markAsRead(conversationId, messageId)` - POST `/conversations/:id/read`

**File:** `src/controllers/conversations.controller.ts`

### 2.2 Conversation Controller - Group Management

- `addMembers(conversationId, userIds[])` - POST `/conversations/:id/members`
- `removeMember(conversationId, userId)` - DELETE `/conversations/:id/members/:userId`
- `updateGroupInfo(title, avatar)` - PATCH `/conversations/:id`
- `makeAdmin(conversationId, userId)` - POST `/conversations/:id/admins/:userId`
- `removeAdmin(conversationId, userId)` - DELETE `/conversations/:id/admins/:userId`
- `leaveGroup(conversationId)` - POST `/conversations/:id/leave`
- `getUnreadCount(conversationId)` - GET `/conversations/:id/unread`

**File:** `src/controllers/conversations.controller.ts`

### 2.3 User Controller - Online Status

- `updateOnlineStatus(status)` - PATCH `/users/me/status`
- `getOnlineUsers(userIds[])` - POST `/users/online-status`

**File:** `src/controllers/users.controller.ts`

### 2.4 Cập nhật Routes

- Thêm các routes mới vào `conversations.route.ts`
- Thêm routes vào `users.route.ts`
- Thêm middleware kiểm tra quyền admin cho group actions

**Files:** `src/routes/conversations.route.ts`, `src/routes/users.route.ts`

## Phase 3: Backend - Socket Events

### 3.1 Typing Indicators

- Event: `typing:start` - user bắt đầu typing
- Event: `typing:stop` - user ngừng typing
- Broadcast tới room: `conv:${conversationId}`

**File:** `src/socket/index.ts`

### 3.2 Online Status

- Track user online/offline khi connect/disconnect
- Broadcast `user:status` event tới friends/conversation members
- Update `lastSeen` khi disconnect

**File:** `src/socket/index.ts`

### 3.3 Read Receipts

- Event: `message:read` - mark message as read
- Broadcast tới conversation members
- Update `readBy` array in message

**File:** `src/socket/index.ts`

### 3.4 Message Actions

- Event: `message:edited` - broadcast edited message
- Event: `message:deleted` - broadcast deletion
- Event: `message:reaction` - broadcast reaction add/remove
- Event: `message:pinned` - broadcast pin/unpin

**File:** `src/socket/index.ts`

### 3.5 Group Events

- Event: `group:member-added` - broadcast new member
- Event: `group:member-removed` - broadcast member removal
- Event: `group:info-updated` - broadcast group info changes
- Event: `group:admin-changed` - broadcast admin changes

**File:** `src/socket/index.ts`

## Phase 4: Frontend - API Client

### 4.1 Thêm API Functions

Thêm tất cả các functions tương ứng với backend APIs:

- Message actions (edit, delete, react, pin, star, search)
- Group management (add/remove members, update info, admin actions)
- Online status (update status, get online users)
- Read receipts (mark as read, get unread count)

**File:** `Day2-mobile/src/api.ts`

### 4.2 TypeScript Types

Cập nhật types cho:

- `Message` type với các fields mới
- `Conversation` type với group fields
- `User` type với online status
- `Reaction` type

**File:** `Day2-mobile/src/api.ts`

## Phase 5: Frontend - UI Components

### 5.1 Message Components

**MessageBubble Component** (new)

- Display reactions below message
- Show edited indicator
- Show reply preview
- Context menu (reply, edit, delete, react, pin, forward, star)
- Read receipts indicators (single check, double check, blue check)

**File:** `Day2-mobile/src/components/MessageBubble.tsx` (new)

**ReactionPicker Component** (new)

- Emoji picker overlay
- Quick reactions (❤️ 👍 😂 😮 😢 🙏)
- Custom emoji search

**File:** `Day2-mobile/src/components/ReactionPicker.tsx` (new)

**MessageContextMenu Component** (new)

- Action sheet với options: Reply, Edit, Delete, React, Pin, Forward, Copy, Star
- Conditional rendering based on message ownership & permissions

**File:** `Day2-mobile/src/components/MessageContextMenu.tsx` (new)

**ReplyPreview Component** (new)

- Show replied message above input box
- Cancel button to clear reply

**File:** `Day2-mobile/src/components/ReplyPreview.tsx` (new)

### 5.2 Typing Indicator Component

**TypingIndicator Component** (new)

- Animated dots
- Show user names who are typing
- Auto-hide after timeout

**File:** `Day2-mobile/src/components/TypingIndicator.tsx` (new)

### 5.3 Online Status Components

**OnlineStatusBadge Component** (new)

- Green dot for online
- Gray dot for offline
- Yellow dot for away
- Show on avatars

**File:** `Day2-mobile/src/components/OnlineStatusBadge.tsx` (new)

**LastSeenText Component** (new)

- Format last seen timestamp
- "Online now", "Active 5m ago", etc.

**File:** `Day2-mobile/src/components/LastSeenText.tsx` (new)

### 5.4 Group Management Components

**GroupInfoModal Component** (new)

- Group avatar, name, description
- Member list with avatars
- Add member button
- Leave group button
- Admin controls (if user is admin)

**File:** `Day2-mobile/src/components/GroupInfoModal.tsx` (new)

**AddMembersModal Component** (new)

- Search users
- Select multiple users
- Add to group button

**File:** `Day2-mobile/src/components/AddMembersModal.tsx` (new)

**MemberListItem Component** (new)

- Show member info
- Admin badge
- Remove button (for admins)
- Make admin button (for group creator)

**File:** `Day2-mobile/src/components/MemberListItem.tsx` (new)

### 5.5 Message Search Component

**MessageSearchModal Component** (new)

- Search input
- Results list with context
- Jump to message in conversation
- Filter by type (text, images, files)

**File:** `Day2-mobile/src/components/MessageSearchModal.tsx` (new)

### 5.6 Pinned Messages Component

**PinnedMessagesBar Component** (new)

- Show at top of chat
- Swipeable carousel if multiple pinned
- Jump to pinned message
- Unpin button (for admins)

**File:** `Day2-mobile/src/components/PinnedMessagesBar.tsx` (new)

## Phase 6: Frontend - Chat Screen Updates

### 6.1 Cập nhật Chat.tsx

- Integrate MessageBubble component
- Add typing indicator below messages
- Handle message actions (edit, delete, react, reply)
- Show pinned messages bar
- Add message search button
- Handle read receipts
- Long press for context menu
- Reply functionality

**File:** `Day2-mobile/src/screens/Chat.tsx`

### 6.2 Cập nhật Conversations.tsx

- Show unread count badges
- Show last message preview with reactions
- Show online status on avatars
- Show typing indicator in preview
- Group chat indicators
- Pull to refresh

**File:** `Day2-mobile/src/screens/Conversations.tsx`

## Phase 7: Frontend - Socket Integration

### 7.1 Socket Listeners

Thêm listeners trong Chat.tsx:

- `typing:start` / `typing:stop`
- `user:status`
- `message:read`
- `message:edited`
- `message:deleted`
- `message:reaction`
- `message:pinned`
- `group:*` events

**File:** `Day2-mobile/src/screens/Chat.tsx`

### 7.2 Typing Emitter

- Detect user typing (debounced)
- Emit `typing:start` when start typing
- Auto-emit `typing:stop` after 3 seconds of no activity
- Clear on send message

**File:** `Day2-mobile/src/screens/Chat.tsx`

### 7.3 Online Status Tracking

- Update UI when `user:status` received
- Show online/offline in real-time
- Update last seen timestamps

**File:** `Day2-mobile/src/screens/Chat.tsx` và `Conversations.tsx`

## Phase 8: Enhancements & Polish

### 8.1 Message Pagination

- Load more messages on scroll to top
- Infinite scroll implementation
- Loading indicator
- Jump to latest button when scrolled up

**File:** `Day2-mobile/src/screens/Chat.tsx`

### 8.2 Unread Count System

- Track unread per conversation
- Show badges on conversation list
- Clear unread when open conversation
- Mark as unread option

**Files:** Backend + Frontend integration

### 8.3 User Profile Popups

- Show user profile on avatar click
- User info, online status, last seen
- Actions: Start chat, View profile, Block

**File:** `Day2-mobile/src/components/UserProfileModal.tsx` (new)

### 8.4 Notifications

- Local notifications for new messages
- Sound effects
- Badge count on app icon
- Notification settings per conversation

**Integration:** React Native notifications

### 8.5 Message Forwarding

- Select multiple messages
- Choose conversations to forward to
- Forward with/without attribution

**File:** `Day2-mobile/src/components/ForwardMessageModal.tsx` (new)

### 8.6 Voice Messages (optional)

- Record audio
- Send voice message
- Audio player in message bubble
- Waveform visualization

**Files:** New audio components

### 8.7 Link Previews

- Detect URLs in messages
- Fetch Open Graph metadata
- Show preview card
- Cache previews

**Backend:** Add link preview endpoint

**Frontend:** LinkPreview component

### 8.8 Message Selection Mode

- Long press to enter selection mode
- Select multiple messages
- Bulk actions: Delete, Forward, Star
- Select all button

**File:** `Day2-mobile/src/screens/Chat.tsx`

### 8.9 Performance Optimizations

- Virtualized message list
- Image lazy loading
- Message caching
- Debounce typing indicators
- Optimize re-renders

**Files:** Throughout frontend

### 8.10 Error Handling & Retry

- Handle failed message sends
- Retry mechanism
- Show sending status
- Offline mode support

**Files:** Throughout frontend & backend

## Implementation Order

Recommend thực hiện theo thứ tự:

1. **Phase 1 + 2**: Backend models & APIs (foundation)
2. **Phase 3**: Socket events (real-time)
3. **Phase 4**: Frontend API client (connection)
4. **Phase 5.1-5.3**: Basic UI components (core features)
5. **Phase 6.1**: Integrate into Chat.tsx (make it work)
6. **Phase 7**: Socket integration (real-time UI)
7. **Phase 5.4-5.6**: Advanced UI components (group & search)
8. **Phase 6.2**: Update Conversations.tsx (polish list)
9. **Phase 8**: Enhancements (nice-to-have)

## Testing Checklist

- [ ] Send/receive messages with reactions
- [ ] Edit/delete messages sync across devices
- [ ] Typing indicators work in real-time
- [ ] Online status updates correctly
- [ ] Read receipts show accurately
- [ ] Group management (add/remove members)
- [ ] Message search finds correct results
- [ ] Pin/unpin messages
- [ ] Reply to messages
- [ ] Forward messages
- [ ] Unread counts accurate
- [ ] Pagination works smoothly
- [ ] Multiple devices stay in sync
- [ ] Offline/online transitions
- [ ] Performance with large conversations

### To-dos

- [ ] Update backend models (Message, Conversation, User) with new fields for reactions, read receipts, online status, group management
- [ ] Create backend controllers and routes for message actions (edit, delete, react, pin), group management, online status
- [ ] Implement socket events for typing indicators, online status, read receipts, message actions, group events
- [ ] Add API functions in frontend for all new backend endpoints with proper TypeScript types
- [ ] Create message-related UI components: MessageBubble, ReactionPicker, MessageContextMenu, ReplyPreview
- [ ] Create typing indicator and online status components
- [ ] Create group management components: GroupInfoModal, AddMembersModal, MemberListItem
- [ ] Create MessageSearchModal and PinnedMessagesBar components
- [ ] Integrate all components into Chat.tsx with message actions, typing, reactions, reply
- [ ] Update Conversations.tsx with unread counts, online status, typing indicators, group indicators
- [ ] Add socket listeners and emitters for real-time updates in Chat.tsx and Conversations.tsx
- [ ] Implement enhancements: pagination, notifications, forwarding, performance optimizations, error handling