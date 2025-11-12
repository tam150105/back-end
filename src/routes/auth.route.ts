import { Router } from "express";
import { register, login, refresh, logout } from "../controllers/auth.controller";
import { UserModel } from "../models/user.model";

import rateLimit from 'express-rate-limit';
import { sendOtp, verifyOtp, resendOtp } from '../controllers/otp.controller';
import { validateEmail } from '../middlewares/validateEmail';
import { testSmtpConnection } from '../services/email.service';
// Simple in-memory rate limit store
const loginAttempts = new Map<string, { count: number; resetTime: number }>();

// Custom rate limit middleware
const loginAccountLimiter = (req: any, res: any, next: any) => {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 1 * 60 * 1000; // 1 phút
  const max = 360; // tối đa 3 lần

  // Clean up expired entries
  for (const [key, value] of loginAttempts.entries()) {
    if (now > value.resetTime) {
      loginAttempts.delete(key);
    }
  }

  const current = loginAttempts.get(ip);
  
  if (!current) {
    // First attempt
    loginAttempts.set(ip, { count: 1, resetTime: now + windowMs });
    console.log(`🔑 First login attempt from ${ip}`);
    next();
  } else if (now > current.resetTime) {
    // Window expired, reset
    loginAttempts.set(ip, { count: 1, resetTime: now + windowMs });
    console.log(`🔑 Login window reset for ${ip}`);
    next();
  } else if (current.count >= max) {
    // Rate limit exceeded
    console.log(`🚫 Rate limit exceeded for ${ip} (${current.count}/${max})`);
    res.status(429).json({ error: "Too many login attempts. Try again later." });
  } else {
    // Increment count
    current.count++;
    console.log(`🔑 Login attempt ${current.count}/${max} from ${ip}`);
    next();
  }
};

const router = Router();
// limiter OTP: 5 lần/5 phút/IP
const otpLimiter = rateLimit({
	windowMs: 5 * 60 * 1000,
	max: 5,
	standardHeaders: true,
	legacyHeaders: false,
});

// Test route để kiểm tra rate limit
router.get("/test-limit", loginAccountLimiter, (req, res) => {
  console.log("✅ Test route accessed");
  res.json({ message: "Test route - rate limit working" });
});

router.post("/register", register);
// gắn limiter ngay trước controller login
router.post("/login", loginAccountLimiter, login);
router.post("/refresh", refresh);
router.post("/logout", logout);
// OTP
router.post('/send-otp', otpLimiter, validateEmail, sendOtp);
router.post('/verify-otp', verifyOtp);
router.post('/resend-otp', otpLimiter, validateEmail, resendOtp);

// Check email verification status
router.get('/check-verification/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const user = await UserModel.findOne({ email }).select('email isEmailVerified');
    
    if (!user) {
      return res.status(404).json({ 
        message: 'User not found',
        isEmailVerified: false 
      });
    }
    
    res.json({
      email: user.email,
      isEmailVerified: user.isEmailVerified,
      message: user.isEmailVerified ? 'Email đã được xác thực' : 'Email chưa được xác thực'
    });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Send OTP for email verification (for existing users)
router.post('/send-verification-otp', otpLimiter, validateEmail, async (req, res) => {
  try {
    const { email } = req.body;
    
    // Check if user exists
    const user = await UserModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ 
        message: 'User not found. Please register first.',
        error: 'USER_NOT_FOUND'
      });
    }
    
    // Check if email is already verified
    if (user.isEmailVerified) {
      return res.status(400).json({ 
        message: 'Email đã được xác thực rồi.',
        error: 'EMAIL_ALREADY_VERIFIED'
      });
    }
    
    // Send OTP
    const { sendOtp } = await import('../controllers/otp.controller');
    return sendOtp(req, res);
    
  } catch (error) {
    console.error('Send verification OTP error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Test SMTP connection (for debugging)
router.get('/test-smtp', async (req, res) => {
  try {
    const result = await testSmtpConnection();
    
    if (result.success) {
      return res.status(200).json({
        success: true,
        message: 'SMTP connection successful',
        details: result.details
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'SMTP connection failed',
        error: result.error,
        details: result.details
      });
    }
  } catch (error: any) {
    console.error('Test SMTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to test SMTP connection',
      error: error?.message || 'Unknown error'
    });
  }
});

export default router;
