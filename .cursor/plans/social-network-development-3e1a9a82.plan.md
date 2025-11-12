<!-- 3e1a9a82-1678-4d11-88ea-753bb64b752c 71077fe6-56e8-4da9-847f-a7762404b073 -->
# Hoàn thiện Hệ thống Chat & Video Call

## Tổng quan

Hoàn thiện hệ thống chat và video call với đầy đủ tính năng trước khi phát triển mạng xã hội.

---

## Giai đoạn 0: Tính năng CƠ BẢN (Bắt buộc trước tiên)

### 0.1 Tìm kiếm & Tạo Conversation

**Backend** (`src/controllers/users.controller.ts`):

- `GET /users/search?q=query` - Tìm kiếm user theo tên/email/username
- Trả về danh sách users (không bao gồm bản thân)
- Hỗ trợ pagination

**Backend** (`src/controllers/conversations.controller.ts`):

- Kiểm tra API `POST /conversations` đã hoạt động chưa
- Tự động tạo conversation 1-1 nếu chưa có
- Không cho phép tạo duplicate conversation giữa 2 người

**Frontend** (`src/screens/Conversations.tsx`):

- Nút "Tạo chat mới" ở header
- Modal/Screen tìm kiếm user
- Hiển thị kết quả tìm kiếm với avatar, tên, username
- Click vào user → tạo conversation mới hoặc mở conversation đã có
- Hiển thị "Đang tìm..." khi search
- Hiển thị "Không tìm thấy" khi không có kết quả

**API Functions** (`src/api.ts`):

```typescript
export const searchUsers = async (query: string) => {
  const res = await api.get<User[]>(`/users/search?q=${query}`);
  return res.data;
};

export const getOrCreateConversation = async (userId: string) => {
  // Tìm conversation đã có với user này
  // Nếu không có thì tạo mới
  const res = await api.post<Conversation>('/conversations', { 
    members: [userId] 
  });
  return res.data;
};
```

### 0.2 Fix & Hiển thị danh sách Conversation

**Kiểm tra Backend**:

- Verify API `GET /conversations` đang trả về đúng data
- Check authorization middleware
- Check conversation members filter

**Frontend** (`src/screens/Conversations.tsx`):

- Debug tại sao danh sách trống
- Kiểm tra API call có lỗi không
- Kiểm tra token authentication
- Hiển thị loading state khi đang tải
- Hiển thị empty state đúng cách
- Thêm pull-to-refresh

**Cải thiện UI Conversation Item**:

- Hiển thị avatar người chat (lấy từ members)
- Hiển thị tên người chat hoặc tên nhóm
- Hiển thị preview tin nhắn cuối cùng
- Hiển thị thời gian tin nhắn cuối
- Phân biệt chat 1-1 vs nhóm (icon khác nhau)

### 0.3 Tạo nhóm chat

**Frontend**:

- Nút "Tạo nhóm" ở header
- Modal chọn nhiều người
- Đặt tên nhóm
- Tạo nhóm với API

**Backend**:

- API `POST /conversations` với `isGroup: true`
- Cần ít nhất 3 người (1 admin + 2 members)

---

## Giai đoạn 1: Tính năng Chat cơ bản

### 1.1 Reaction & Tương tác với tin nhắn

**Backend** (`src/models/message.model.ts`, `src/controllers/conversations.controller.ts`):

- Thêm field `reactions` vào Message: array chứa `{userId, emoji}`
- Thêm field `replyTo` để trả lời/quote tin nhắn
- Thêm field `editedAt` cho tin nhắn đã chỉnh sửa
- Thêm field `deletedAt` để xóa mềm (giữ lịch sử)
- Thêm field `forwardedFrom` cho tin nhắn forward

**API Routes**:

- `POST /conversations/:id/messages/:msgId/react` - Thêm/xóa reaction
- `GET /conversations/:id/messages/:msgId/reactions` - Lấy danh sách reaction
- `PUT /conversations/:id/messages/:msgId` - Sửa tin nhắn
- `DELETE /conversations/:id/messages/:msgId` - Xóa tin nhắn (soft delete)
- `POST /conversations/:id/messages/:msgId/reply` - Trả lời tin nhắn
- `POST /conversations/:id/messages/:msgId/forward` - Forward tin nhắn

**Frontend** (Mobile/Web):

- Nhấn giữ tin nhắn hiện menu: React, Reply, Forward, Delete, Edit
- Emoji picker để chọn reaction
- Hiển thị số lượng và danh sách người reaction
- UI hiển thị tin nhắn được quote khi reply
- Sửa tin nhắn inline với chữ "(đã chỉnh sửa)"
- Placeholder cho tin nhắn đã xóa

**Socket Events**:

- `message:reacted` - Ai đó react tin nhắn
- `message:edited` - Tin nhắn bị sửa
- `message:deleted` - Tin nhắn bị xóa

### 1.2 Đã xem (Read Receipts) & Trạng thái

**Backend**:

- Sử dụng field `readBy` đã có trong Message model
- Thêm field `lastSeen` vào User model
- Thêm field `onlineStatus` (online/offline/away)

**API Routes**:

- `POST /conversations/:id/messages/read` - Đánh dấu đã đọc
- `GET /conversations/:id/read-status` - Lấy trạng thái đã xem
- `PATCH /users/status` - Cập nhật trạng thái online

**Frontend**:

- Hiển thị dấu tích: ✓ đã gửi, ✓✓ đã nhận, ✓✓ (xanh) đã xem
- Hiển thị "Đã xem bởi X, Y, Z" trong nhóm
- Hiển thị chấm online/offline trên avatar
- Hiển thị "hoạt động X phút trước"

**Socket Events**:

- `message:read` - Ai đó đọc tin nhắn của bạn
- `user:status` - Trạng thái online/offline thay đổi

### 1.3 Đang nhập (Typing Indicators)

**Backend**:

- Real-time qua Socket.IO (không cần lưu database)

**Socket Events**:

- `typing:start` - Bắt đầu gõ
- `typing:stop` - Ngừng gõ

**Frontend**:

- Hiển thị "Đang nhập..." dưới cùng chat
- Tự động tắt sau 3 giây không gõ
- Hiển thị nhiều người đang gõ trong nhóm

### 1.4 Tin nhắn thoại (Voice Messages)

**Backend**:

- Mở rộng upload routes cho file audio
- Thêm field `duration` vào metadata của file

**API Routes**:

- `POST /files/audio` - Upload file audio
- Thêm `type: 'audio'` vào các loại tin nhắn

**Frontend**:

- Component ghi âm (web: MediaRecorder API, mobile: expo-av)
- Hiển thị sóng âm thanh (waveform)
- Nút play/pause
- Hiển thị thời lượng audio

---

## Giai đoạn 2: Tính năng Chat nâng cao

### 2.1 Tìm kiếm tin nhắn

**Backend**:

- `GET /conversations/:id/search?q=query` - Tìm kiếm trong conversation
- Full-text search với MongoDB text index

**Frontend**:

- Thanh search trong header chat
- Highlight tin nhắn tìm thấy
- Nhảy đến tin nhắn được tìm

### 2.2 Ghim tin nhắn (Pin Messages)

**Backend**:

- Thêm array `pinnedMessages` vào Conversation model
- `POST /conversations/:id/pin/:msgId` - Ghim tin nhắn
- `DELETE /conversations/:id/pin/:msgId` - Bỏ ghim

**Frontend**:

- Ghim từ menu tin nhắn
- Hiển thị tin ghim ở đầu chat
- Tối đa 3 tin nhắn ghim mỗi conversation

### 2.3 Thư viện Media

**Backend**:

- `GET /conversations/:id/media?type=image|video|file` - Lấy tất cả media

**Frontend**:

- Tab Media trong thông tin conversation
- Hiển thị grid ảnh/video
- Lightbox để xem ảnh
- Tải xuống/chia sẻ

### 2.4 Xem trước Link (Link Preview)

**Backend**:

- Service lấy metadata link dùng Open Graph API
- `POST /utils/link-preview` - Lấy thông tin link

**Frontend**:

- Tự động phát hiện URL trong tin nhắn
- Hiển thị card với title, mô tả, ảnh
- Cache preview

---

## Giai đoạn 3: Cải thiện Chat nhóm

### 3.1 Quản lý nhóm

**Backend**:

- Thêm vai trò admin vào Conversation model
- Thêm `groupSettings` (mô tả, icon, quyền)

**API Routes**:

- `PUT /conversations/:id/info` - Đổi tên/icon nhóm
- `POST /conversations/:id/members` - Thêm thành viên
- `DELETE /conversations/:id/members/:userId` - Xóa thành viên
- `PUT /conversations/:id/admins/:userId` - Đặt làm admin
- `POST /conversations/:id/leave` - Rời nhóm

**Frontend**:

- Màn hình thông tin nhóm với danh sách thành viên
- UI thêm thành viên
- Quyền admin (xóa thành viên, đổi cài đặt)
- Nút rời nhóm

### 3.2 Thông báo nhóm

**Backend**:

- Thêm mute/unmute conversation
- Tùy chỉnh thông báo mỗi conversation

**API Routes**:

- `POST /conversations/:id/mute` - Tắt thông báo
- `DELETE /conversations/:id/mute` - Bật thông báo

**Frontend**:

- Toggle mute/unmute trong thông tin conversation
- Icon mute trên danh sách conversation

---

## Giai đoạn 4: Cải thiện Video Call

### 4.1 Group Video Calls

**Backend**:

- Hỗ trợ nhiều người trong Call model
- Kiến trúc Mesh hoặc SFU cho cuộc gọi nhiều người

**Socket Events**:

- `call:participant-joined` - Người mới vào
- `call:participant-left` - Người rời đi

**Frontend**:

- Layout grid cho nhiều video stream
- Phát hiện người đang nói (active speaker)
- Danh sách người tham gia

### 4.2 Chia sẻ màn hình (Screen Sharing)

**Backend**:

- Không cần thay đổi (peer-to-peer)

**Frontend**:

- Nút share màn hình trong UI cuộc gọi
- Screen track qua WebRTC
- Chuyển đổi giữa camera và màn hình

### 4.3 Chất lượng cuộc gọi & Thống kê

**Backend**:

- Lưu metrics vào Call model
- Thêm field `quality` (poor/fair/good/excellent)

**Frontend**:

- Chỉ số chất lượng mạng (bandwidth, latency)
- Hiển thị stats
- Tự động điều chỉnh chất lượng theo mạng

### 4.4 Cài đặt cuộc gọi

**Frontend**:

- Màn hình test camera/mic trước khi gọi
- Bật/tắt camera/mic trước khi vào
- Chuyển camera trước/sau (mobile)
- Chọn audio output (loa/tai nghe/bluetooth)
- Chế độ picture-in-picture (mobile)

### 4.5 Lịch sử cuộc gọi & Thông báo

**Backend**:

- Mở rộng Call model với `callType` (missed/rejected/completed)
- Thêm thông báo cuộc gọi nhỡ

**API Routes**:

- `GET /calls/history` - Lấy lịch sử cuộc gọi
- `GET /calls/missed` - Đếm cuộc gọi nhỡ

**Frontend**:

- UI lịch sử cuộc gọi với filter
- Thông báo cuộc gọi nhỡ với badge
- Nút gọi lại
- Hiển thị thời lượng cuộc gọi

---

## Giai đoạn 5: Cải thiện UI/UX

### 5.1 Chat UI

- Scroll mượt xuống cuối khi có tin mới
- Nhóm tin nhắn theo thời gian (Hôm nay, Hôm qua...)
- Đường kẻ ngăn tin chưa đọc
- Nút nhảy đến tin chưa đọc
- Emoji picker tốt hơn (có danh mục, tìm kiếm)
- Hỗ trợ GIF (Giphy/Tenor)
- Sticker (tùy chọn)

### 5.2 Danh sách Conversation

- Swipe để thực hiện hành động (lưu trữ, tắt âm, xóa)
- Lưu trữ conversation
- Đánh dấu yêu thích
- Sắp xếp: Gần đây, Chưa đọc, Yêu thích
- Preview tin nhắn cuối
- Badge số tin chưa đọc
- Pull to refresh

### 5.3 Call UI

- Giao diện toàn màn hình
- Animation đang kết nối
- Animation chuông đổ
- Màn hình kết thúc với thống kê
- Cửa sổ nổi (chế độ thu nhỏ)

---

## Giai đoạn 6: Tối ưu hiệu năng

### 6.1 Tối ưu tải tin nhắn

- Pagination dựa trên cursor
- Virtual scrolling cho conversation dài
- Load tin nhắn cũ theo yêu cầu
- Cache tin nhắn (IndexedDB/SQLite)

### 6.2 Tối ưu Media

- Nén ảnh trước khi upload
- Lazy loading cho ảnh/video
- Tạo thumbnail cho video
- Progressive image loading

### 6.3 Tối ưu Socket

- Logic reconnect với exponential backoff
- Hàng đợi tin nhắn khi offline
- Đồng bộ tin nhắn pending khi reconnect
- Cơ chế heartbeat

---

## Giai đoạn 7: Tính năng thêm

### 7.1 Mentions & Thông báo

- @mention người dùng trong nhóm
- Push notification cho mention
- Tùy chọn thông báo (tất cả/chỉ mention/tắt)

### 7.2 Tin nháp (Drafts)

- Lưu tin nháp ở local
- Khôi phục khi mở lại conversation

### 7.3 Mã hóa đầu cuối (Tùy chọn)

- Dùng WebCrypto API cho E2E
- Key exchange qua Signal Protocol
- Lưu tin nhắn đã mã hóa

---

## File cần cập nhật

**Backend**:

- `src/models/message.model.ts` - reactions, replyTo, editedAt
- `src/models/user.model.ts` - lastSeen, onlineStatus
- `src/models/conversation.model.ts` - pinnedMessages, mutedBy
- `src/controllers/conversations.controller.ts` - Tất cả API mới
- `src/socket/index.ts` - Event typing, status, reaction

**Frontend**:

- `src/screens/Chat.tsx` - Reaction, reply, edit
- `src/screens/Conversations.tsx` - Read receipts, online status
- `src/screens/CallScreen.tsx` - Share màn hình, group call
- `src/components/MessageItem.tsx` - Component mới cho tin nhắn
- `src/components/ReactionPicker.tsx` - Emoji picker
- `src/components/VoiceRecorder.tsx` - Ghi âm
- `src/api.ts` - Thêm API functions
- `src/socket.ts` - Lắng nghe socket events mới

---

## Thứ tự ưu tiên

### ⭐ Ưu tiên CAO (Core features):

1. **Reaction & Reply tin nhắn** - Cơ bản nhất
2. **Sửa & Xóa tin nhắn** - Quan trọng cho UX
3. **Read receipts** - Biết ai đã xem
4. **Typing indicators** - Biết ai đang gõ
5. **Online status** - Biết ai online
6. **Quản lý nhóm** - Thêm/xóa thành viên
7. **Cải thiện chất lượng call** - Ổn định cuộc gọi

### 📌 Ưu tiên VỪA (Enhanced UX):

8. **Voice messages** - Tin nhắn thoại
9. **Tìm kiếm tin nhắn** - Tìm lại tin cũ
10. **Ghim tin nhắn** - Highlight tin quan trọng
11. **Thư viện media** - Xem lại ảnh/video
12. **Group video calls** - Gọi nhóm
13. **Share màn hình** - Demo/hỗ trợ
14. **Lịch sử call** - Xem lại cuộc gọi

### 💡 Ưu tiên THẤP (Nice to have):

15. **Link preview** - Xem trước link
16. **GIF/Sticker** - Vui hơn
17. **Mentions** - Tag người
18. **Message drafts** - Lưu tin nháp
19. **E2E encryption** - Bảo mật cao

### To-dos

- [ ] Reaction & Reply tin nhắn - Backend (model, API), Socket events, Frontend UI với emoji picker
- [ ] Sửa & Xóa tin nhắn - Thêm editedAt/deletedAt, API update/delete, UI với indicator
- [ ] Read receipts - Sử dụng readBy field, API đánh dấu đã đọc, UI với dấu tích ✓✓
- [ ] Typing indicator - Socket events typing:start/stop, UI hiển thị 'Đang nhập...'
- [ ] Online status - Thêm lastSeen/onlineStatus vào User, Socket events, UI chấm xanh/xám
- [ ] Tin nhắn thoại - Upload audio, Component ghi âm, Waveform, Player controls
- [ ] Tìm kiếm tin nhắn - Full-text search API, UI search bar, Highlight kết quả
- [ ] Ghim tin nhắn - pinnedMessages array, API pin/unpin, UI hiển thị tin ghim
- [ ] Thư viện media - API lấy media theo type, Grid view, Lightbox xem ảnh
- [ ] Link preview - Service Open Graph, API lấy metadata, UI card preview
- [ ] Quản lý nhóm - Admin roles, API thêm/xóa thành viên, Cài đặt nhóm, UI quản lý
- [ ] Thông báo nhóm - Mute/unmute API, UI toggle, Icon mute
- [ ] Group video call - Multi-party WebRTC, Grid layout, Active speaker detection
- [ ] Share màn hình - Screen track WebRTC, UI toggle camera/screen
- [ ] Chất lượng call - Network quality indicator, Bandwidth detection, Adaptive quality
- [ ] Cài đặt call - Pre-call screen, Test camera/mic, Device selection
- [ ] Lịch sử call - Cuộc gọi nhỡ, Filters, Notifications, Badge
- [ ] Polish Chat UI - Smooth scroll, Nhóm tin theo thời gian, Separator chưa đọc, Emoji picker tốt hơn
- [ ] Cải thiện danh sách - Swipe actions, Archive, Sort options, Unread badge
- [ ] Tối ưu hiệu năng - Pagination, Virtual scroll, Cache, Nén ảnh, Socket optimization