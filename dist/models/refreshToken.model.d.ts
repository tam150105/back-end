import mongoose, { Document, Model } from "mongoose";
export interface IRefreshToken extends Document {
    user: mongoose.Types.ObjectId;
    token: string;
    expiresAt: Date;
    createdAt: Date;
    revokedAt?: Date;
}
export declare const RefreshTokenModel: Model<IRefreshToken>;
//# sourceMappingURL=refreshToken.model.d.ts.map