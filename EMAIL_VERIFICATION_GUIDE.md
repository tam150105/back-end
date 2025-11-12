# Email Verification Guide

## Thêm field `isEmailVerified` vào User Model

### 1. **Model Changes**

**File:** `src/models/user.model.ts`

```typescript
export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  time: Date;    
  role: "user" | "admin" | "manager";
  createdAt: Date;
  updatedAt: Date;
  avatar?: string;
  isEmailVerified: boolean; // ✅ Thêm field mới
}

const userSchema = new Schema<IUser>({
  // ... other fields
  isEmailVerified: { type: Boolean, default: false }, // ✅ Default: false
});
```

### 2. **API Changes**

#### **Register Response**
```json
{
  "user": {
    "_id": "user_id",
    "name": "John Doe",
    "email": "user@example.com",
    "role": "user",
    "avatar": "",
    "isEmailVerified": true // ✅ Email đã verified qua OTP
  },
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token"
}
```

#### **Login Response**
```json
{
  "user": {
    "_id": "user_id",
    "name": "John Doe", 
    "email": "user@example.com",
    "role": "user",
    "avatar": "",
    "isEmailVerified": true // ✅ Trạng thái verify
  },
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token"
}
```

#### **GET /me Response**
```json
{
  "_id": "user_id",
  "name": "John Doe",
  "email": "user@example.com", 
  "role": "user",
  "avatar": "",
  "isEmailVerified": true, // ✅ Trạng thái verify
  "createdAt": "2025-01-08T...",
  "updatedAt": "2025-01-08T..."
}
```

### 3. **New Endpoint**

#### **Check Email Verification Status**
**GET** `/auth/check-verification/:email`

**Response (Verified):**
```json
{
  "email": "user@example.com",
  "isEmailVerified": true,
  "message": "Email đã được xác thực"
}
```

**Response (Not Verified):**
```json
{
  "email": "user@example.com", 
  "isEmailVerified": false,
  "message": "Email chưa được xác thực"
}
```

**Response (User Not Found):**
```json
{
  "message": "User not found",
  "isEmailVerified": false
}
```

### 4. **Workflow**

#### **Registration Flow:**
1. User register → `POST /auth/register` (creates user with `isEmailVerified: false`)
2. User gửi OTP → `POST /auth/send-otp`
3. User verify OTP → `POST /auth/verify-otp` (updates `isEmailVerified: true`)

#### **Login Flow (with Email Verification Check):**
1. User login → `POST /auth/login`
2. **Check `isEmailVerified`**: Nếu `false` → trả về lỗi 403
3. Nếu `true` → đăng nhập thành công

#### **Existing User Verification:**
1. User cố gắng login với email chưa verify → nhận lỗi 403
2. User gửi OTP → `POST /auth/send-verification-otp`
3. User verify OTP → `POST /auth/verify-otp` (updates `isEmailVerified: true`)
4. User login lại → thành công

### 5. **New Endpoints**

#### **Send Verification OTP (for existing users)**
**POST** `/auth/send-verification-otp`

**Request:**
```json
{
  "email": "user@example.com"
}
```

**Response (Success):**
```json
{
  "message": "Đã gửi OTP"
}
```

**Response (User Not Found):**
```json
{
  "message": "User not found. Please register first.",
  "error": "USER_NOT_FOUND"
}
```

**Response (Already Verified):**
```json
{
  "message": "Email đã được xác thực rồi.",
  "error": "EMAIL_ALREADY_VERIFIED"
}
```

#### **Login Response (Email Not Verified)**
**POST** `/auth/login`

**Response (Email Not Verified):**
```json
{
  "message": "Email chưa được xác thực. Vui lòng kiểm tra email và xác thực trước khi đăng nhập.",
  "error": "EMAIL_NOT_VERIFIED",
  "email": "user@example.com"
}
```

### 6. **Frontend Usage**

#### **Login with Email Verification Check**
```typescript
const login = async (email: string, password: string) => {
  try {
    const response = await fetch('https://backend36.dev/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    
    if (response.status === 403 && data.error === 'EMAIL_NOT_VERIFIED') {
      return { success: false, needsVerification: true, email };
    }
    
    if (response.ok) {
      localStorage.setItem('accessToken', data.accessToken);
      return { success: true, user: data.user };
    }
    
    throw new Error(data.message);
  } catch (error) {
    return { success: false, error: error.message };
  }
};
```

#### **Check Verification Status**
```typescript
const checkEmailVerification = async (email: string) => {
  try {
    const response = await fetch(`https://backend36.dev/auth/check-verification/${email}`);
    const data = await response.json();
    return data.isEmailVerified;
  } catch (error) {
    console.error('Error checking verification:', error);
    return false;
  }
};
```

#### **Send Verification OTP**
```typescript
const sendVerificationOTP = async (email: string) => {
  try {
    const response = await fetch('https://backend36.dev/auth/send-verification-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      return { success: true, message: data.message };
    }
    
    return { success: false, error: data.message };
  } catch (error) {
    return { success: false, error: 'Network error' };
  }
};
```

### 6. **Database Migration**

Đối với users hiện tại trong database:

```javascript
// MongoDB query để update users cũ
db.users.updateMany(
  { isEmailVerified: { $exists: false } },
  { $set: { isEmailVerified: false } }
);
```

### 7. **Testing**

#### **Test với Postman:**

1. **Check verification status:**
   - `GET https://backend36.dev/auth/check-verification/user@example.com`

2. **Complete verification flow:**
   - `POST /auth/send-otp` → `POST /auth/verify-otp` → `GET /auth/check-verification/email`

3. **Check in user data:**
   - `GET /me` (with auth token)

### 8. **Benefits**

- ✅ **Security**: Đảm bảo email thật
- ✅ **User Trust**: Users biết email đã verified
- ✅ **Feature Control**: Có thể giới hạn tính năng cho verified users
- ✅ **Analytics**: Track verification rates
- ✅ **Compliance**: Đáp ứng yêu cầu email verification

### 9. **Next Steps**

- Thêm email verification requirement cho một số tính năng
- Implement email verification reminder
- Add verification badge trong UI
- Track verification metrics
