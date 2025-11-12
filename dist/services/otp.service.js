"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAndSendOtp = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const otp_model_1 = require("../models/otp.model");
const email_service_1 = require("./email.service");
const OTP_EXPIRATION_MS = 5 * 60 * 1000;
function generateOtp() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}
async function createAndSendOtp(email) {
    var _a, _b;
    try {
        const otp = generateOtp();
        const otpHash = await bcryptjs_1.default.hash(otp, 10);
        const expiresAt = new Date(Date.now() + OTP_EXPIRATION_MS);
        await otp_model_1.OtpModel.updateMany({ email, isUsed: false }, { isUsed: true });
        await otp_model_1.OtpModel.create({ email, otpHash, expiresAt, isUsed: false });
        try {
            await (0, email_service_1.sendOtpEmail)(email, otp);
            console.log(`✅ OTP sent successfully to ${email}`);
            return {
                message: 'Đã gửi OTP',
                emailSent: true,
                otpCreated: true,
                expiresAt,
            };
        }
        catch (err) {
            console.error('❌ Email sending failed:', (err === null || err === void 0 ? void 0 : err.response) || (err === null || err === void 0 ? void 0 : err.message) || err);
            let errorMessage = 'Gửi email OTP thất bại. Vui lòng thử lại sau.';
            let errorCode = 'EMAIL_SEND_FAILED';
            if (((_a = err === null || err === void 0 ? void 0 : err.code) === null || _a === void 0 ? void 0 : _a.toUpperCase()) === 'EAUTH' || (err === null || err === void 0 ? void 0 : err.message)?.includes('authentication failed') || (err === null || err === void 0 ? void 0 : err.responseCode) === 535) {
                console.error('❌ SMTP Authentication Error Details:', {
                    code: err === null || err === void 0 ? void 0 : err.code,
                    responseCode: err === null || err === void 0 ? void 0 : err.responseCode,
                    response: err === null || err === void 0 ? void 0 : err.response,
                    message: err === null || err === void 0 ? void 0 : err.message,
                });
                errorMessage =
                    'Lỗi xác thực email. OTP đã được tạo, vui lòng thử gửi lại OTP hoặc liên hệ quản trị viên.';
                errorCode = 'SMTP_AUTH_FAILED';
            }
            else if (((_b = err === null || err === void 0 ? void 0 : err.code) === null || _b === void 0 ? void 0 : _b.toUpperCase()) === 'ECONNECTION' || (err === null || err === void 0 ? void 0 : err.code) === 'ETIMEDOUT') {
                errorMessage =
                    'Không thể kết nối đến dịch vụ email. OTP đã được tạo, vui lòng thử gửi lại OTP sau.';
                errorCode = 'SMTP_CONNECTION_FAILED';
            }
            else if ((err === null || err === void 0 ? void 0 : err.message)?.includes('not properly configured')) {
                errorMessage =
                    'Dịch vụ email chưa được cấu hình. OTP đã được tạo, vui lòng liên hệ quản trị viên.';
                errorCode = 'EMAIL_NOT_CONFIGURED';
            }
            return {
                message: errorMessage,
                emailSent: false,
                otpCreated: true,
                error: err === null || err === void 0 ? void 0 : err.message || 'Email sending failed',
                errorCode,
                warning: true,
                expiresAt,
            };
        }
    }
    catch (error) {
        console.error('❌ Failed to create OTP record:', error);
        return {
            message: 'Không thể tạo OTP. Vui lòng thử lại sau.',
            emailSent: false,
            otpCreated: false,
            error: (error === null || error === void 0 ? void 0 : error.message) || 'OTP creation failed',
            errorCode: 'OTP_CREATION_FAILED',
            warning: true,
        };
    }
}
exports.createAndSendOtp = createAndSendOtp;
//# sourceMappingURL=otp.service.js.map

