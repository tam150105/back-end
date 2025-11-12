import mongoose, { Schema, Document, Model } from "mongoose";export interface ICall extends Document {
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

const CallSchema = new Schema<ICall>({
    conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
    initiatorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    participants: [{ type: Schema.Types.ObjectId, ref: "User" }],
    type: { type: String, enum: ['video', 'audio'], default: 'video' },
    status: { type: String, enum: ['initiated', 'ringing', 'active', 'ended', 'rejected'], default: 'initiated' },
    startedAt: { type: Date, default: Date.now },
    endedAt: Date,
    duration: Number,
    metadata: {
      roomId: String,
      sdpOffer: String,
      sdpAnswer: String
    }
  }, { timestamps: true });
  
  CallSchema.index({ conversationId: 1, status: 1 });
  CallSchema.index({ participants: 1, startedAt: -1 });
  
  export const CallModel = mongoose.model<ICall>("Call", CallSchema);