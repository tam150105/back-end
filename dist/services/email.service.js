"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.transporter = void 0;
exports.testSmtpConnection = testSmtpConnection;
exports.sendOtpEmail = sendOtpEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
const env_1 = require("../config/env");
const host = env_1.env.EMAIL_HOST?.trim();
const port = Number(env_1.env.EMAIL_PORT || 587); // cast về number
const user = env_1.env.EMAIL_USER?.trim(); // Simple trim - keep it simple
const pass = env_1.env.EMAIL_PASS?.trim(); // Simple trim - keep it simple
const from = env_1.env.EMAIL_FROM?.trim(); // Simple trim - keep it simple
// Extract email from "Name <email>" format if needed
const fromEmail = from?.includes('<') ? from.match(/<(.+)>/)?.[1]?.trim() || from : from;
const fromName = from?.includes('<') ? from.match(/(.+)</)?.[1]?.trim() : '';
// Validate required email configuration
if (!host || !user || !pass || !from) {
    const missing = [];
    if (!host)
        missing.push('EMAIL_HOST');
    if (!user)
        missing.push('EMAIL_USER');
    if (!pass)
        missing.push('EMAIL_PASS');
    if (!from)
        missing.push('EMAIL_FROM');
    console.error('❌ Missing required email environment variables:', missing.join(', '));
    console.error('Please check your .env file and ensure all email configuration is set');
}
exports.transporter = nodemailer_1.default.createTransport({
    host,
    port,
    secure: port === 465, // 465 => SSL, 587 => STARTTLS
    auth: { user, pass },
    tls: {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: false // Set to false for development, true for production
    },
    // Add connection timeout
    connectionTimeout: 60000,
    greetingTimeout: 30000,
    socketTimeout: 60000,
    // Connection pooling for better performance
    pool: true,
    maxConnections: 1,
    maxMessages: 3,
    // Debug mode for troubleshooting (temporary)
    debug: false, // Disable debug mode (was causing issues)
    logger: false, // Disable logger
});
// test kết nối để lòi lỗi auth ngay lập tức
if (host && user && pass && from) {
    console.log('🔧 Email config loaded:', {
        host,
        port,
        user: user ? user.substring(0, 20) + '...' : '(empty)',
        userFull: user, // Log full username to verify
        passLength: pass?.length || 0,
        passFirstChars: pass ? pass.substring(0, 15) + '...' : '(empty)',
        passLastChars: pass ? '...' + pass.substring(pass.length - 10) : '(empty)',
        passStartsWithXsmtpsib: pass?.startsWith('xsmtpsib-') || false,
        from: fromEmail || from
    });
    exports.transporter
        .verify()
        .then(() => {
        console.log('✅ SMTP Verified OK, ready to send mail');
    })
        .catch((err) => {
        const error = err;
        console.error('❌ SMTP Verify Failed on startup');
        console.error('Error message:', error?.message || err);
        console.error('Error code:', error?.code);
        console.error('SMTP Response Code:', error?.responseCode);
        console.error('SMTP Response:', error?.response);
        // Log exact credentials being used (for debugging)
        console.error('🔍 Credentials being used:', {
            host,
            port,
            user: user,
            userLength: user?.length || 0,
            passLength: pass?.length || 0,
            passStartsWithXsmtpsib: pass?.startsWith('xsmtpsib-') || false,
            passFirstChars: pass ? pass.substring(0, 15) : '(empty)',
            passLastChars: pass ? pass.substring(pass.length - 10) : '(empty)',
            from: fromEmail
        });
        // Check if password format is correct
        if (pass?.startsWith('xsmtpsib-')) {
            console.error('⚠️ Password format looks correct (xsmtpsib- format)');
            console.error('⚠️ But authentication failed. Possible causes:');
            console.error('   1. Password might not match the key in Brevo');
            console.error('   2. Username might not match the key');
            console.error('   3. Key might not be activated yet');
            console.error('   4. Brevo account might have issues');
        }
        else {
            console.error('⚠️ Password format might be incorrect');
            console.error('⚠️ Expected format: xsmtpsib-...');
        }
        console.error('Full error:', JSON.stringify(error, null, 2));
    });
}
else {
    console.warn('⚠️ Skipping SMTP verification due to missing configuration');
}
// Test SMTP connection (can be called manually for debugging)
async function testSmtpConnection() {
    if (!host || !user || !pass || !from) {
        return {
            success: false,
            error: 'Missing email configuration',
            details: {
                host: !!host,
                user: !!user,
                pass: !!pass,
                from: !!from
            }
        };
    }
    try {
        await exports.transporter.verify();
        return {
            success: true,
            details: {
                host,
                port,
                from: fromEmail,
                message: 'SMTP connection verified successfully'
            }
        };
    }
    catch (error) {
        return {
            success: false,
            error: error?.message || 'SMTP verification failed',
            details: {
                code: error?.code,
                responseCode: error?.responseCode,
                response: error?.response,
                command: error?.command,
                host,
                port,
                user: user.substring(0, 10) + '...',
                from: fromEmail
            }
        };
    }
}
async function sendOtpEmail(to, otp) {
    // Validate configuration before sending
    if (!host || !user || !pass || !from) {
        throw new Error('Email service not properly configured. Please check environment variables.');
    }
    const html = `
    <div style="font-family:Arial, sans-serif; line-height:1.6">
      <h2>Xác minh email</h2>
      <p>Mã OTP của bạn:</p>
      <div style="font-size:24px;font-weight:700;letter-spacing:4px;color:#007bff">${otp}</div>
      <p>Mã hết hạn sau 5 phút.</p>
      <p style="color:#666;font-size:12px">Nếu bạn không yêu cầu mã này, vui lòng bỏ qua email này.</p>
    </div>
  `;
    try {
        // Use fromEmail (extracted email) for sending, but format nicely
        const fromAddress = fromName ? `${fromName} <${fromEmail}>` : fromEmail;
        const result = await exports.transporter.sendMail({
            from: fromAddress, // Format: "Name <email>" or just "email"
            to, // Recipient email
            subject: 'Mã OTP xác minh email',
            html,
        });
        console.log('✅ Email sent successfully:', result.messageId);
        return result;
    }
    catch (error) {
        console.error('❌ Failed to send email:', error);
        // Enhanced error handling for SMTP authentication errors
        if (error?.code === 'EAUTH' || error?.responseCode === 535) {
            const authError = new Error('SMTP authentication failed');
            authError.code = 'EAUTH';
            authError.responseCode = error?.responseCode;
            authError.response = error?.response;
            throw authError;
        }
        // Check for connection errors
        if (error?.code === 'ECONNECTION' || error?.code === 'ETIMEDOUT') {
            const connError = new Error('SMTP connection failed. Please check your network connection and SMTP settings.');
            connError.code = error.code;
            throw connError;
        }
        // Check for configuration errors
        if (error?.message?.includes('not properly configured')) {
            throw new Error('Email service not properly configured. Please check environment variables.');
        }
        // Generic error with more details
        const detailedError = new Error(error?.message || 'Failed to send email');
        detailedError.code = error?.code;
        detailedError.responseCode = error?.responseCode;
        throw detailedError;
    }
}
//# sourceMappingURL=email.service.js.map