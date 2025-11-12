import { Document, Model } from "mongoose";
export interface IOtp extends Document {
    email: string;
    otpHash: string;
    expiresAt: Date;
    isUsed: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export declare const OtpModel: Model<IOtp>;
//# sourceMappingURL=otp.model.d.ts.map