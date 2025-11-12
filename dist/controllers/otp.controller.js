"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendOtp = sendOtp;
exports.verifyOtp = verifyOtp;
exports.resendOtp = resendOtp;
const otp_model_1 = require("../models/otp.model");
const user_model_1 = require("../models/user.model");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const otp_service_1 = require("../services/otp.service");
async function sendOtp(req, res) {
    var _a;
    const { email } = req.body;
    try {
        const result = await (0, otp_service_1.createAndSendOtp)(email);
        return res.status(200).json(result);
    }
    catch (error) {
        console.error('❌ sendOtp error:', error);
        return res.status(500).json({
            message: 'Không thể gửi OTP. Vui lòng thử lại sau.',
            emailSent: false,
            otpCreated: false,
            error: ((_a = error) === null || _a === void 0 ? void 0 : _a.message) || 'sendOtp failed',
        });
    }
}
async function verifyOtp(req, res) {
    const { email, otp } = req.body;
    if (!email || !otp)
        return res.status(400).json({ message: 'Thiếu email hoặc OTP' });
    const record = await otp_model_1.OtpModel.findOne({ email, isUsed: false }).sort({ createdAt: -1 });
    if (!record)
        return res.status(400).json({ message: 'OTP không hợp lệ' });
    if (record.expiresAt.getTime() < Date.now())
        return res.status(400).json({ message: 'OTP đã hết hạn' });
    const ok = await bcryptjs_1.default.compare(otp, record.otpHash);
    if (!ok)
        return res.status(400).json({ message: 'OTP không hợp lệ' });
    record.isUsed = true;
    await record.save();
    // Cập nhật trạng thái verify cho user nếu họ đã tồn tại
    const existingUser = await user_model_1.UserModel.findOne({ email });
    if (existingUser) {
        existingUser.isEmailVerified = true;
        await existingUser.save();
        console.log(`✅ Updated email verification status for user: ${email}`);
    }
    return res.status(200).json({ message: 'Xác thực OTP thành công' });
}
async function resendOtp(req, res) {
    return sendOtp(req, res);
}
//# sourceMappingURL=otp.controller.js.map