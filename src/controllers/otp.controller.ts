import { Request, Response } from 'express';
import { OtpModel } from '../models/otp.model';
import { UserModel } from '../models/user.model';
import { createAndSendOtp } from '../services/otp.service';

export async function sendOtp(req: Request, res: Response) {
	const { email } = req.body as { email: string };

	try {
		const result = await createAndSendOtp(email);
		return res.status(200).json(result);
	} catch (error: any) {
		console.error('❌ sendOtp error:', error);
		return res.status(500).json({
			message: 'Không thể gửi OTP. Vui lòng thử lại sau.',
			emailSent: false,
			otpCreated: false,
			error: error?.message || 'sendOtp failed',
		});
	}
}

export async function verifyOtp(req: Request, res: Response) {
	const { email, otp } = req.body as { email: string; otp: string };
	if (!email || !otp) return res.status(400).json({ message: 'Thiếu email hoặc OTP' });

	const record = await OtpModel.findOne({ email, isUsed: false }).sort({ createdAt: -1 });
	if (!record) return res.status(400).json({ message: 'OTP không hợp lệ' });
	if (record.expiresAt.getTime() < Date.now()) return res.status(400).json({ message: 'OTP đã hết hạn' });

	const ok = await bcrypt.compare(otp, record.otpHash);
	if (!ok) return res.status(400).json({ message: 'OTP không hợp lệ' });

	record.isUsed = true;
	await record.save();

	// Cập nhật trạng thái verify cho user nếu họ đã tồn tại
	const existingUser = await UserModel.findOne({ email });
	if (existingUser) {
		existingUser.isEmailVerified = true;
		await existingUser.save();
		console.log(`✅ Updated email verification status for user: ${email}`);
	}

	return res.status(200).json({ message: 'Xác thực OTP thành công' });
}

export async function resendOtp(req: Request, res: Response) {
	return sendOtp(req, res);
}