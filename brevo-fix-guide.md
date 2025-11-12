# Fix Brevo SMTP Authentication

## Lỗi hiện tại: 535 5.7.8 Authentication failed

### Bước 1: Kiểm tra Brevo Dashboard
1. Login vào https://app.brevo.com/
2. Vào **Settings → SMTP & API**
3. Tìm section **SMTP**
4. Kiểm tra credentials:
   - Username: `98cb04001@smtp-brevo.com`
   - Password: `ajXkHlC7MdhpV29c`

### Bước 2: Tạo SMTP Key mới
Nếu credentials cũ không work:
1. Trong **Settings → SMTP & API**
2. Tìm **SMTP** section
3. Click **"Generate new SMTP key"** hoặc **"Create SMTP key"**
4. Copy credentials mới
5. Update file `.env` trên VPS

### Bước 3: Verify Domain
1. Vào **Settings → Senders & IP**
2. Verify domain `backend36.dev`
3. Hoặc verify email `no-reply@backend36.dev`

### Bước 4: Kiểm tra Account Status
1. Vào **Account → Plan & Usage**
2. Kiểm tra account có bị suspend không
3. Kiểm tra quota có bị exceed không

### Bước 5: Update .env trên VPS
```bash
# SSH vào VPS
ssh ubuntu@your-vps-ip

# Vào thư mục project
cd ~/your-project-folder

# Edit file .env
nano .env
```

Update email config:
```env
# Email Configuration - Brevo SMTP (credentials mới)
EMAIL_HOST=smtp-relay.brevo.com
EMAIL_PORT=587
EMAIL_USER=new_smtp_username_from_brevo
EMAIL_PASS=new_smtp_password_from_brevo
EMAIL_FROM="ZoLa <no-reply@backend36.dev>"
```

### Bước 6: Restart và Test
```bash
# Restart server
pm2 restart all

# Test với Postman
# URL: https://backend36.dev/auth/send-otp
# Body: {"email": "titrucly005@gmail.com"}
```

### Bước 7: Debug Logs
Kiểm tra logs để xem:
- ✅ `SMTP Verified OK, ready to send mail`
- ❌ `SMTP Verify Failed` - cần check lại credentials
