# Quick Test Checklist - Messaging Features

## Setup (1 phút)
- [ ] Mở 2 trình duyệt/2 cửa sổ ẩn danh
- [ ] Đăng nhập với 2 user khác nhau (User A và User B)
- [ ] Tạo conversation giữa 2 user
- [ ] Mở cả 2 cửa sổ song song

---

## Quick Test (5 phút)

### 1. Edit/Delete Messages
- [ ] User A gửi tin nhắn "Hello"
- [ ] Long press → Edit → Sửa thành "Hello World"
- [ ] User B thấy "(edited)" real-time?
- [ ] Long press → Delete → User B thấy message biến mất?

### 2. Typing Indicators
- [ ] User B bắt đầu gõ → User A thấy "typing..."?
- [ ] User B ngừng gõ 3s → Indicator biến mất?
- [ ] User B gửi tin → Indicator biến mất ngay?

### 3. Online Status
- [ ] User A online → User B thấy badge xanh trên avatar?
- [ ] User A đóng tab → User B thấy "Last seen X minutes ago"?

### 4. Read Receipts
- [ ] User A gửi tin → User B mở conversation
- [ ] User A thấy ✓✓ (double check) trên tin nhắn?

### 5. Reply to Messages
- [ ] Long press tin nhắn → Chọn "Reply"
- [ ] Reply Preview hiển thị phía trên input?
- [ ] Gửi reply → Tin nhắn có preview của original message?

### 6. Unread Counts
- [ ] User A gửi 3 tin nhắn
- [ ] User B chưa mở conversation → Badge hiển thị "3"?
- [ ] User B mở conversation → Badge biến mất?

---

## Group Chat Test (3 phút)

### 7. Group Management
- [ ] Tạo group với 3+ members
- [ ] Mở Group Info (icon ℹ️) → Click "Add Members"
- [ ] Thêm member → Tất cả thấy member mới?
- [ ] Click "Make Admin" → Member có badge "Admin"?
- [ ] Click "Remove" → Member bị xóa khỏi group?

### 8. Pin Messages
- [ ] Long press tin nhắn → Chọn "Pin"
- [ ] Pinned Messages Bar xuất hiện ở đầu conversation?
- [ ] Click vào pinned message → Jump to message?

---

## Search Test (2 phút)

### 9. Message Search
- [ ] Click icon 🔍 trong header
- [ ] Nhập từ khóa → Kết quả hiển thị?
- [ ] Click kết quả → Jump to message trong conversation?

---

## Visual Check (1 phút)

- [ ] Reactions hiển thị dưới messages?
- [ ] Context menu hiển thị đầy đủ options?
- [ ] Online status badge trên avatars?
- [ ] Unread count badge trên conversations?
- [ ] Typing indicator animation?

---

## ❌ Nếu có lỗi:

1. **Mở Console (F12)** → Xem errors
2. **Mở Network tab** → Kiểm tra API calls
3. **Kiểm tra Socket connection** → Xem socket events
4. **Xem server logs** → Tìm backend errors

---

## ✅ Pass nếu:
- Tất cả tính năng hoạt động real-time giữa 2 users
- UI hiển thị đúng và đẹp
- Không có errors trong console
- Data sync đúng giữa frontend và backend

---

**Tổng thời gian test: ~10 phút**

