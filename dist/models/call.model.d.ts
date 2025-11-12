import mongoose, { Document } from "mongoose";
export interface ICall extends Document {
    conversationId: mongoose.Types.ObjectId;
    initiatorId: mongoose.Types.ObjectId;
    participants: mongoose.Types.ObjectId[];
    type: 'video' | 'audio';
    status: 'initiated' | 'ringing' | 'active' | 'ended' | 'rejected';
    startedAt: Date;
    endedAt?: Date;
    duration?: number;
    metadata?: {
        roomId: string;
        sdpOffer?: string;
        sdpAnswer?: string;
        screenSharing?: {
            isActive: boolean;
            userId?: mongoose.Types.ObjectId;
        };
    };
}
export declare const CallModel: mongoose.Model<ICall, {}, {}, {}, mongoose.Document<unknown, {}, ICall, {}, {}> & ICall & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
//# sourceMappingURL=call.model.d.ts.map