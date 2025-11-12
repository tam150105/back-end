import mongoose, { Schema, Document, Model } from "mongoose";
 export interface ITodo extends Document{
      title: string;
  done: boolean;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
 }

const TodoSchema = new Schema<ITodo>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    done: { type: Boolean, default: false },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);
 
TodoSchema.index({ title: 1, createdAt: -1 });

export const TodoModel = mongoose.model<ITodo>("Todo", TodoSchema);
