import { UserModel } from "../models/user.model";
import { Request, Response } from "express";
import { hashPassword, comparePassword } from "../utils/password";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt";
import bcrypt from "bcryptjs";
import { RefreshTokenModel } from "../models/refreshToken.model";

import dotenv from "dotenv";
import { createAndSendOtp } from "../services/otp.service";
dotenv.config();

// post /auth/register`
export async function register(req: Request, res: Response) {
  try {
      const { name, email, role, password, username } = req.body;
  const existing = await UserModel.findOne({ email });
    if (existing) {
    return res.status(400).json({ message: 'Email already in use' });
  }

  // Tạo username mặc định nếu không có hoặc validate nếu user cung cấp
  let normalizedUsername: string | undefined = undefined;
  
  if (typeof username === "string" && username.trim().length > 0) {
    // User cung cấp username tùy chỉnh
    normalizedUsername = username.trim().toLowerCase();
    const usernamePattern = /^[a-z0-9.]{3,50}$/;
    if (!usernamePattern.test(normalizedUsername)) {
      return res.status(400).json({ message: "Invalid username. Use 3-50 chars: a-z, 0-9, ." });
    }
    const existingUsername = await UserModel.findOne({ username: normalizedUsername });
    if (existingUsername) {
      return res.status(409).json({ message: "Username already taken" });
    }
  } else {
    // Tạo username mặc định từ email
    const emailPrefix = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    let baseUsername = emailPrefix.length >= 3 ? emailPrefix : name.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (baseUsername.length < 3) baseUsername = 'user';
    
    // Đảm bảo username duy nhất bằng cách thêm số
    normalizedUsername = baseUsername;
    let counter = 1;
    while (await UserModel.findOne({ username: normalizedUsername })) {
      normalizedUsername = `${baseUsername}${counter}`;
      counter++;
    }
  }

  const passwordHash = await hashPassword(password);
  //tao user moi với email chưa verified (sẽ verify sau)
  const user = await UserModel.create({ 
    name, 
    email, 
    role, 
    passwordHash,
    username: normalizedUsername,
    isEmailVerified: false // Email chưa được verify, cần verify OTP sau
  });

   // tạo token
 const accessToken = signAccessToken({ sub: user.id, email: user.email , role: user.role });
    const refreshToken = signRefreshToken({ sub: user.id, email: user.email, role: user.role });

    let otpResult = await createAndSendOtp(email);
    console.log("🔐 OTP result after registration:", otpResult);
    if (!otpResult) {
      otpResult = {
        message: "Không thể tạo OTP. Vui lòng thử lại sau.",
        emailSent: false,
        otpCreated: false,
        warning: true,
        errorCode: "OTP_UNKNOWN_STATE"
      };
    }

    res.status(201).json({ user, accessToken, refreshToken, otp: otpResult });
  }
    catch (err) {
        res.status(500).json({ message: 'Internal server error' });
    }
}
// post /auth/login
export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;
    console.log("Login attempt for:", email);

    const user = await UserModel.findOne({ email });
    if (!user) {
      console.log("User not found:", email);
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) {
      console.log("Invalid password for:", email);
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // Check if email is verified
    if (!user.isEmailVerified) {
      console.log("Email not verified for:", email);
      return res.status(403).json({ 
        message: "Email chưa được xác thực. Vui lòng kiểm tra email và xác thực trước khi đăng nhập.",
        error: "EMAIL_NOT_VERIFIED",
        email: email
      });
    }
    
    console.log("Login successful for:", email);
    //1 sinh token

    const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    const refreshToken = signRefreshToken({ sub: user.id, email: user.email, role: user.role });
    //2 hash RT truoc khi luu vao db
    const hashedRT = await bcrypt.hash(refreshToken, 10);
    //3 luu hashedRT vao db
    await RefreshTokenModel.create({ user: user.id, token: hashedRT
      , expiresAt: new Date(Date.now() + 7*24*60*60*1000) });
    //4 tra ve user + accessToken + refreshToken

    return res.json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || "",
        username: user.username,
        isEmailVerified: user.isEmailVerified,
      },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return res.status(500).json({ message: "Login failed" });
  }
}

// POST /auth/refresh
export async function refresh(req: Request, res: Response) {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: "No token provided" });
    // 1) Verify JWT Refresh Token (check signature, expiry)
    const payload = verifyRefreshToken(token);
    // Ensure we have required fields; fallback to DB if legacy tokens lack them
    let email = payload.email as string | undefined;
    let role = payload.role as "user" | "admin" | "manager" | undefined;
    if (!email || !role) {
      const dbUser = await UserModel.findById(payload.sub).select("email role");
      if (!dbUser) return res.status(401).json({ message: "Invalid refresh token" });
      email = dbUser.email;
      role = dbUser.role as "user" | "admin" | "manager";
    }
    // 2) Check if token is in database
    const stored = await RefreshTokenModel.findOne({
      user : payload.sub,
      revokedAt: null
    })
    if (!stored) return res.status(401).json({ message: "Invalid refresh token" });
        // 3) So sánh hash
const isMatch = await bcrypt.compare(token, stored.token);
if (!isMatch) return res.status(401).json({ message: "Invalid refresh token" });
        // 4) Rotation: revoke token cũ
 stored.revokedAt = new Date();
  await stored.save();
      // 5) Sinh Access Token + Refresh Token mới
    const newAT = signAccessToken({ sub: payload.sub, email: email!, role: role! });
    const newRT = signRefreshToken({ sub: payload.sub, email: email!, role: role! });
    // 6) Hash RT mới và lưu vào DB
    const hashedRT = await bcrypt.hash(newRT, 10);
   await RefreshTokenModel.create({
      user: payload.sub,
      token: hashedRT,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
        return res.json({ accessToken: newAT, refreshToken: newRT });




  } catch (err :any) {
        console.error("Refresh error:", err.message);

    return res.status(401).json({ message: "Invalid refresh token" });
  }
}
// POST /auth/logout
export async function logout(req : Request, res: Response) {
  try {
    const { token } = req.body;
    if(!token) return res.status(400).json({ message: "No token provided" });
    // decode token to get userId
    const payload = verifyRefreshToken(token);
    // revoke all refresh tokens of this user
    await RefreshTokenModel.updateMany({ user: payload.sub, revokedAt: null }, { revokedAt: new Date() });
    return  res.json({ message: "Logged out successfully" });
  } catch (err) {
    return res.status(500).json({ message: "Logout failed" });
  }
  
}

