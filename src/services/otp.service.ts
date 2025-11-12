import bcrypt from 'bcryptjs';

import { OtpModel } from '../models/otp.model';
import { sendOtpEmail } from './email.service';

export type OtpSendResult = {
	message: string;
	emailSent: boolean;
	otpCreated: boolean;
	error?: string;
	errorCode?: string;
	warning?: boolean;
	expiresAt?: Date;
};

const OTP_EXPIRATION_MS = 5 * 60 * 1000;

function generateOtp(): string {
	return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function createAndSendOtp(email: string): Promise<OtpSendResult> {
	try {
		const otp = generateOtp();
		const otpHash = await bcrypt.hash(otp, 10);
		const expiresAt = new Date(Date.now() + OTP_EXPIRATION_MS);

		await OtpModel.updateMany({ email, isUsed: false }, { isUsed: true });
		await OtpModel.create({ email, otpHash, expiresAt, isUsed: false });

		try {
			await sendOtpEmail(email, otp);
			console.log(`✅ OTP sent successfully to ${email}`);
			return {
				message: 'Đã gửi OTP',
				emailSent: true,
				otpCreated: true,
				expiresAt,
			};
		} catch (err: any) {
			console.error('❌ Email sending failed:', err?.response || err?.message || err);

			let errorMessage = 'Gửi email OTP thất bại. Vui lòng thử lại sau.';
			let errorCode = 'EMAIL_SEND_FAILED';

			if (
				err?.code === 'EAUTH' ||
				err?.message?.includes('authentication failed') ||
				err?.responseCode === 535
			) {
				console.error('❌ SMTP Authentication Error Details:', {
					code: err?.code,
					responseCode: err?.responseCode,
					response: err?.response,
					message: err?.message,
				});
				errorMessage =
					'Lỗi xác thực email. OTP đã được tạo, vui lòng thử gửi lại OTP hoặc liên hệ quản trị viên.';
				errorCode = 'SMTP_AUTH_FAILED';
			} else if (err?.code === 'ECONNECTION' || err?.code === 'ETIMEDOUT') {
				errorMessage =
					'Không thể kết nối đến dịch vụ email. OTP đã được tạo, vui lòng thử gửi lại OTP sau.';
				errorCode = 'SMTP_CONNECTION_FAILED';
			} else if (err?.message?.includes('not properly configured')) {
				errorMessage =
					'Dịch vụ email chưa được cấu hình. OTP đã được tạo, vui lòng liên hệ quản trị viên.';
				errorCode = 'EMAIL_NOT_CONFIGURED';
			}

			return {
				message: errorMessage,
				emailSent: false,
				otpCreated: true,
				error: err?.message || 'Email sending failed',
				errorCode,
				warning: true,
				expiresAt,
			};
		}
	} catch (error: any) {
		console.error('❌ Failed to create OTP record:', error);
		return {
			message: 'Không thể tạo OTP. Vui lòng thử lại sau.',
			emailSent: false,
			otpCreated: false,
			error: error?.message || 'OTP creation failed',
			errorCode: 'OTP_CREATION_FAILED',
			warning: true,
		};
	}
}

