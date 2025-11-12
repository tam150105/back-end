import { Document, Model } from "mongoose";
export interface IUser extends Document {
    name: string;
    email: string;
    passwordHash: string;
    time: Date;
    role: "user" | "admin" | "manager";
    createdAt: Date;
    updatedAt: Date;
    avatar?: string;
    username?: string;
    isEmailVerified: boolean;
    onlineStatus?: "online" | "offline" | "away";
    lastSeen?: Date;
    statusMessage?: string;
}
export declare const UserModel: Model<IUser>;
//# sourceMappingURL=user.model.d.ts.map