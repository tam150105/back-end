"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const user_model_1 = require("../models/user.model");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const otp_controller_1 = require("../controllers/otp.controller");
const validateEmail_1 = require("../middlewares/validateEmail");
const email_service_1 = require("../services/email.service");
// Simple in-memory rate limit store
const loginAttempts = new Map();
// Custom rate limit middleware
const loginAccountLimiter = (req, res, next) => {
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
    }
    else if (now > current.resetTime) {
        // Window expired, reset
        loginAttempts.set(ip, { count: 1, resetTime: now + windowMs });
        console.log(`🔑 Login window reset for ${ip}`);
        next();
    }
    else if (current.count >= max) {
        // Rate limit exceeded
        console.log(`🚫 Rate limit exceeded for ${ip} (${current.count}/${max})`);
        res.status(429).json({ error: "Too many login attempts. Try again later." });
    }
    else {
        // Increment count
        current.count++;
        console.log(`🔑 Login attempt ${current.count}/${max} from ${ip}`);
        next();
    }
};
const router = (0, express_1.Router)();
// limiter OTP: 5 lần/5 phút/IP
const otpLimiter = (0, express_rate_limit_1.default)({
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
router.post("/register", auth_controller_1.register);
// gắn limiter ngay trước controller login
router.post("/login", loginAccountLimiter, auth_controller_1.login);
router.post("/refresh", auth_controller_1.refresh);
router.post("/logout", auth_controller_1.logout);
// OTP
router.post('/send-otp', otpLimiter, validateEmail_1.validateEmail, otp_controller_1.sendOtp);
router.post('/verify-otp', otp_controller_1.verifyOtp);
router.post('/resend-otp', otpLimiter, validateEmail_1.validateEmail, otp_controller_1.resendOtp);
// Check email verification status
router.get('/check-verification/:email', async (req, res) => {
    try {
        const { email } = req.params;
        const user = await user_model_1.UserModel.findOne({ email }).select('email isEmailVerified');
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
    }
    catch (error) {
        res.status(500).json({ message: 'Internal server error' });
    }
});
// Send OTP for email verification (for existing users)
router.post('/send-verification-otp', otpLimiter, validateEmail_1.validateEmail, async (req, res) => {
    try {
        const { email } = req.body;
        // Check if user exists
        const user = await user_model_1.UserModel.findOne({ email });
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
        const { sendOtp } = await Promise.resolve().then(() => __importStar(require('../controllers/otp.controller')));
        return sendOtp(req, res);
    }
    catch (error) {
        console.error('Send verification OTP error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});
// Test SMTP connection (for debugging)
router.get('/test-smtp', async (req, res) => {
    try {
        const result = await (0, email_service_1.testSmtpConnection)();
        if (result.success) {
            return res.status(200).json({
                success: true,
                message: 'SMTP connection successful',
                details: result.details
            });
        }
        else {
            return res.status(500).json({
                success: false,
                message: 'SMTP connection failed',
                error: result.error,
                details: result.details
            });
        }
    }
    catch (error) {
        console.error('Test SMTP error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to test SMTP connection',
            error: error?.message || 'Unknown error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=auth.route.js.map