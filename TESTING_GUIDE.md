# Hướng dẫn Test Messaging Features

## Yêu cầu chuẩn bị

1. **Mở 2 trình duyệt hoặc 2 cửa sổ ẩn danh** để test với 2 user khác nhau
2. **Đăng nhập với 2 tài khoản khác nhau** (user A và user B)
3. **Tạo một conversation** giữa 2 user này
4. **Mở cả 2 cửa sổ song song** để quan sát real-time updates

---

## 1. Edit/Delete Messages (Chỉnh sửa/Xóa tin nhắn)

### Test Edit Message:
1. **User A gửi một tin nhắn** trong conversation
2. **Long press vào tin nhắn** (hoặc click phải) → Chọn "Edit"
3. **Sửa nội dung tin nhắn** → Nhấn Save
4. **Kiểm tra:**
   - ✅ Tin nhắn được cập nhật trong cửa sổ User A
   - ✅ Tin nhắn được cập nhật real-time trong cửa sổ User B (có icon "edited")
   - ✅ Tin nhắn có text "(edited)" hiển thị bên dưới

### Test Delete Message:
1. **User A gửi một tin nhắn** 
2. **Long press vào tin nhắn** → Chọn "Delete"
3. **Xác nhận xóa**
4. **Kiểm tra:**
   - ✅ Tin nhắn bị xóa (hoặc hiển thị "Message deleted") trong cả 2 cửa sổ
   - ✅ Socket event `message:deleted` được broadcast
   - ✅ Tin nhắn không còn trong database (soft delete với `deletedAt`)

### Test Edit/Delete của User khác:
1. **User B cố gắng edit/delete tin nhắn của User A**
2. **Kiểm tra:**
   - ✅ API trả về 403 Forbidden
   - ✅ Option edit/delete không hiển thị trong context menu

---

## 2. Typing Indicators Real-time (Chỉ báo đang gõ)

### Test Typing Start:
1. **User A mở conversation với User B**
2. **User B bắt đầu gõ** vào input field
3. **Kiểm tra:**
   - ✅ User A thấy "User B is typing..." (hoặc animated dots) xuất hiện
   - ✅ Socket event `typing:start` được emit
   - ✅ Typing indicator hiển thị trong cửa sổ User A

### Test Typing Stop:
1. **User B đang gõ** (typing indicator đang hiển thị)
2. **User B ngừng gõ** trong 3 giây
3. **Kiểm tra:**
   - ✅ Typing indicator biến mất sau 3 giây
   - ✅ Socket event `typing:stop` được emit tự động
   - ✅ User A không còn thấy typing indicator

### Test Typing khi gửi message:
1. **User B đang gõ**
2. **User B nhấn Send** để gửi tin nhắn
3. **Kiểm tra:**
   - ✅ Typing indicator biến mất ngay lập tức khi gửi
   - ✅ Tin nhắn xuất hiện
   - ✅ Không còn typing indicator sau khi gửi

### Test Multiple Users Typing:
1. **Tạo group chat với 3+ members**
2. **Nhiều user cùng gõ** trong cùng một conversation
3. **Kiểm tra:**
   - ✅ Typing indicator hiển thị tên của tất cả user đang gõ
   - ✅ "User A, User B are typing..."

---

## 3. Online Status (Trạng thái online)

### Test Online Status khi connect:
1. **User A đăng nhập** và mở conversation với User B
2. **Kiểm tra:**
   - ✅ User B thấy User A có badge "online" (chấm xanh) trên avatar
   - ✅ Header hiển thị "Online" hoặc "Active now"
   - ✅ Socket event `user:status` được broadcast

### Test Online Status khi disconnect:
1. **User A đang online**
2. **User A đóng tab/đăng xuất**
3. **Kiểm tra:**
   - ✅ User B thấy User A chuyển sang "offline" (chấm xám)
   - ✅ Header hiển thị "Last seen X minutes ago"
   - ✅ `lastSeen` được cập nhật trong database

### Test Online Status trong Conversations list:
1. **Mở Conversations.tsx**
2. **Kiểm tra:**
   - ✅ Avatar của User B có online status badge
   - ✅ Badge hiển thị đúng trạng thái (xanh = online, xám = offline)
   - ✅ Status cập nhật real-time khi user online/offline

---

## 4. Read Receipts (Xác nhận đã đọc)

### Test Read Receipt khi mở conversation:
1. **User A gửi tin nhắn** cho User B
2. **User B mở conversation**
3. **Kiểm tra:**
   - ✅ Socket event `message:read` được emit
   - ✅ User A thấy tin nhắn có 2 dấu check (✓✓) hoặc check xanh
   - ✅ `readBy` array trong message được cập nhật với `userId` và `readAt`

### Test Read Receipt với multiple messages:
1. **User A gửi 5 tin nhắn** liên tiếp
2. **User B mở conversation**
3. **Kiểm tra:**
   - ✅ Tất cả 5 tin nhắn đều được mark as read
   - ✅ Tất cả đều có read receipt
   - ✅ `unreadCount` của User B về 0

### Test Read Receipt trong UI:
1. **User A gửi tin nhắn**
2. **User B đọc tin nhắn**
3. **Kiểm tra:**
   - ✅ Tin nhắn của User A có icon read receipt (single/double check)
   - ✅ Read receipt hiển thị đúng vị trí (bên dưới tin nhắn, bên phải)

---

## 5. Group Management (Quản lý nhóm)

### Test Create Group:
1. **Tạo group chat** với 3+ members
2. **Kiểm tra:**
   - ✅ Creator được set làm admin tự động
   - ✅ Group có title và members
   - ✅ `isGroup: true` trong database

### Test Add Members:
1. **Mở Group Info Modal** (click vào icon ℹ️ trong header)
2. **Click "Add Members"**
3. **Chọn user muốn thêm** → Click "Add"
4. **Kiểm tra:**
   - ✅ User được thêm vào group
   - ✅ Socket event `group:member-added` được broadcast
   - ✅ Tất cả members thấy user mới trong member list
   - ✅ User mới nhận được tin nhắn thông báo "You were added to the group"

### Test Remove Member:
1. **Admin mở Group Info Modal**
2. **Click "Remove" bên cạnh một member**
3. **Xác nhận xóa**
4. **Kiểm tra:**
   - ✅ Member bị xóa khỏi group
   - ✅ Socket event `group:member-removed` được broadcast
   - ✅ Member không còn thấy conversation
   - ✅ Member nhận được thông báo (nếu có)

### Test Make Admin:
1. **Admin mở Group Info Modal**
2. **Click "Make Admin" bên cạnh một member**
3. **Kiểm tra:**
   - ✅ Member được thêm vào `admins` array
   - ✅ Socket event `group:admin-changed` được broadcast
   - ✅ Member có badge "Admin" trong member list
   - ✅ Member có quyền admin (add/remove members, pin messages, etc.)

### Test Remove Admin:
1. **Admin mở Group Info Modal**
2. **Click "Remove Admin" bên cạnh một admin khác**
3. **Kiểm tra:**
   - ✅ Admin bị xóa khỏi `admins` array
   - ✅ Admin mất quyền admin
   - ✅ Admin không còn badge "Admin"

### Test Leave Group:
1. **Member mở Group Info Modal**
2. **Click "Leave Group"**
3. **Xác nhận rời nhóm**
4. **Kiểm tra:**
   - ✅ Member bị xóa khỏi `members` array
   - ✅ Member không còn thấy conversation
   - ✅ Conversation vẫn còn cho các members khác

### Test Update Group Info:
1. **Admin mở Group Info Modal**
2. **Click "Edit Group Info"**
3. **Thay đổi tên nhóm và avatar**
4. **Kiểm tra:**
   - ✅ Group title được cập nhật
   - ✅ Group avatar được cập nhật
   - ✅ Socket event `group:info-updated` được broadcast
   - ✅ Tất cả members thấy thay đổi

---

## 6. Message Search (Tìm kiếm tin nhắn)

### Test Search Messages:
1. **Mở conversation có nhiều tin nhắn**
2. **Click icon 🔍 (Search)** trong header
3. **Nhập từ khóa** vào search box
4. **Kiểm tra:**
   - ✅ Kết quả tìm kiếm hiển thị các tin nhắn chứa từ khóa
   - ✅ Kết quả hiển thị sender name, message text, timestamp
   - ✅ Click vào kết quả → Jump to message trong conversation

### Test Search với Filters:
1. **Mở Message Search Modal**
2. **Nhập từ khóa và chọn filter** (Text, Images, Files)
3. **Kiểm tra:**
   - ✅ Kết quả được filter theo type
   - ✅ Chỉ hiển thị messages đúng type

### Test Search trong Group:
1. **Mở group chat**
2. **Search messages**
3. **Kiểm tra:**
   - ✅ Kết quả chỉ hiển thị messages trong group này
   - ✅ Có thể search theo sender name

---

## 7. Pin/Unpin Messages (Ghim/Hủy ghim tin nhắn)

### Test Pin Message:
1. **Long press vào một tin nhắn**
2. **Chọn "Pin"**
3. **Kiểm tra:**
   - ✅ Tin nhắn được đánh dấu `isPinned: true`
   - ✅ Pinned Messages Bar xuất hiện ở đầu conversation
   - ✅ Tin nhắn có icon 📌 trong UI
   - ✅ Socket event `message:pinned` được broadcast

### Test Unpin Message:
1. **Click vào icon 📌 trong Pinned Messages Bar**
2. **Hoặc long press vào pinned message** → Chọn "Unpin"
3. **Kiểm tra:**
   - ✅ Tin nhắn bị unpin (`isPinned: false`)
   - ✅ Tin nhắn biến mất khỏi Pinned Messages Bar (nếu là tin cuối cùng)
   - ✅ Icon 📌 biến mất

### Test Multiple Pinned Messages:
1. **Pin nhiều tin nhắn** (3-5 tin)
2. **Kiểm tra:**
   - ✅ Pinned Messages Bar hiển thị tất cả pinned messages
   - ✅ Có thể scroll ngang để xem tất cả
   - ✅ Click vào một pinned message → Jump to message đó

### Test Pin Permission (Group):
1. **Trong group chat, member (không phải admin) cố gắng pin message**
2. **Kiểm tra:**
   - ✅ Chỉ admin mới có quyền pin/unpin messages
   - ✅ Member không thấy option "Pin" trong context menu

---

## 8. Reply to Messages (Trả lời tin nhắn)

### Test Reply:
1. **Long press vào một tin nhắn** → Chọn "Reply"
2. **Kiểm tra:**
   - ✅ Reply Preview xuất hiện phía trên input box
   - ✅ Preview hiển thị sender name và message text
   - ✅ Có button "✕" để cancel reply

### Test Send Reply:
1. **Chọn reply một tin nhắn**
2. **Nhập tin nhắn trả lời** → Nhấn Send
3. **Kiểm tra:**
   - ✅ Tin nhắn mới được gửi với `replyTo` field
   - ✅ Tin nhắn hiển thị reply preview (sender name + message text)
   - ✅ Click vào reply preview → Jump to original message
   - ✅ Reply Preview biến mất sau khi gửi

### Test Reply trong UI:
1. **User A reply tin nhắn của User B**
2. **Kiểm tra:**
   - ✅ Tin nhắn reply có border hoặc bar màu để phân biệt
   - ✅ Reply preview hiển thị đúng sender name và text
   - ✅ User B thấy reply với preview đầy đủ

---

## 9. Unread Counts (Số tin nhắn chưa đọc)

### Test Unread Count khi nhận tin nhắn:
1. **User A gửi tin nhắn** cho User B
2. **User B chưa mở conversation**
3. **Kiểm tra:**
   - ✅ Conversations list của User B có badge unread count = 1
   - ✅ Badge hiển thị số "1" màu đỏ trên avatar
   - ✅ `unreadCount` trong database được tăng lên

### Test Unread Count với multiple messages:
1. **User A gửi 5 tin nhắn** liên tiếp
2. **User B chưa mở conversation**
3. **Kiểm tra:**
   - ✅ Unread count = 5
   - ✅ Badge hiển thị "5" (hoặc "99+" nếu > 99)

### Test Clear Unread Count:
1. **User B có unread count = 5**
2. **User B mở conversation**
3. **Kiểm tra:**
   - ✅ Unread count về 0 ngay lập tức
   - ✅ Badge biến mất khỏi conversation item
   - ✅ API `markAsRead` được gọi
   - ✅ `unreadCount` trong database được set = 0

### Test Unread Count trong Group:
1. **Tạo group chat với 3 members**
2. **User A gửi tin nhắn trong group**
3. **Kiểm tra:**
   - ✅ User B và User C đều có unread count = 1
   - ✅ User A (người gửi) không có unread count
   - ✅ Mỗi member có unread count riêng trong Map

### Test Unread Count Real-time:
1. **User B đang ở Conversations list**
2. **User A gửi tin nhắn**
3. **Kiểm tra:**
   - ✅ Unread count của User B tăng lên real-time (không cần refresh)
   - ✅ Socket event cập nhật unread count
   - ✅ Badge xuất hiện ngay lập tức

---

## Checklist Test Tổng Hợp

### Test với 2 Users (User A và User B):

- [ ] **Edit Message**: User A edit → User B thấy "edited" real-time
- [ ] **Delete Message**: User A delete → User B thấy message biến mất
- [ ] **Typing Indicator**: User B gõ → User A thấy "typing..." real-time
- [ ] **Online Status**: User A online → User B thấy badge xanh
- [ ] **Read Receipt**: User B đọc → User A thấy ✓✓
- [ ] **Unread Count**: User A gửi → User B có badge số unread

### Test với Group (3+ Members):

- [ ] **Add Member**: Admin thêm member → Tất cả thấy member mới
- [ ] **Remove Member**: Admin xóa member → Member bị xóa khỏi group
- [ ] **Pin Message**: Admin pin → Tất cả thấy pinned message bar
- [ ] **Make Admin**: Admin thăng member → Member có quyền admin

### Test UI Components:

- [ ] **Message Search**: Tìm kiếm → Kết quả hiển thị đúng
- [ ] **Reply**: Reply tin nhắn → Preview hiển thị đúng
- [ ] **Reactions**: Thêm reaction → Hiển thị dưới message
- [ ] **Context Menu**: Long press → Menu hiển thị đúng options

---

## Troubleshooting

### Nếu tính năng không hoạt động:

1. **Kiểm tra Console Logs**:
   - Mở Developer Tools (F12)
   - Xem Console để tìm errors
   - Xem Network tab để kiểm tra API calls

2. **Kiểm tra Socket Connection**:
   - Xem Socket.IO connection status
   - Kiểm tra socket events có được emit/receive không

3. **Kiểm tra Database**:
   - Xem MongoDB để kiểm tra data được lưu đúng không
   - Kiểm tra `unreadCount`, `readBy`, `isPinned`, etc.

4. **Kiểm tra Backend Logs**:
   - Xem server logs để tìm errors
   - Kiểm tra API endpoints có hoạt động không

---

## Tips Test Hiệu Quả

1. **Sử dụng 2 trình duyệt khác nhau** (Chrome + Firefox) hoặc **2 cửa sổ ẩn danh**
2. **Mở cả 2 cửa sổ song song** để quan sát real-time updates
3. **Test từng tính năng một** để dễ debug
4. **Kiểm tra cả frontend và backend** để đảm bảo data sync
5. **Test với nhiều users** (group chat) để kiểm tra scalability

---

Chúc bạn test thành công! 🚀

