"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
exports.env = {
    ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || '',
    REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || '',
    ACCESS_EXPIRES: process.env.JWT_ACCESS_EXPIRES || '15m',
    REFRESH_EXPIRES: process.env.JWT_REFRESH_EXPIRES || '7d',
    // email
    EMAIL_HOST: process.env.EMAIL_HOST || '',
    EMAIL_PORT: Number(process.env.EMAIL_PORT || 587),
    EMAIL_USER: process.env.EMAIL_USER || '',
    EMAIL_PASS: process.env.EMAIL_PASS || '',
    EMAIL_FROM: process.env.EMAIL_FROM || '',
};
if (!exports.env.ACCESS_SECRET || !exports.env.REFRESH_SECRET) {
    throw new Error('Missing JWT secrets in .env');
}
// Validate email configuration
if (!exports.env.EMAIL_HOST || !exports.env.EMAIL_USER || !exports.env.EMAIL_PASS || !exports.env.EMAIL_FROM) {
    console.warn('⚠️ Email configuration incomplete. Please check your .env file for:');
    if (!exports.env.EMAIL_HOST)
        console.warn('  - EMAIL_HOST');
    if (!exports.env.EMAIL_USER)
        console.warn('  - EMAIL_USER');
    if (!exports.env.EMAIL_PASS)
        console.warn('  - EMAIL_PASS');
    if (!exports.env.EMAIL_FROM)
        console.warn('  - EMAIL_FROM');
}
//# sourceMappingURL=env.js.map