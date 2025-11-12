import mongoose, { Schema, Document, Model } from "mongoose";
export interface IOrder extends Document {
    user: mongoose.Types.ObjectId;
      items: Array<{ productId: string; qty: number; price: number }>;
  total: number;
  status: "pending" | "paid" | "shipped" | "cancelled";
  createdAt: Date;
  updatedAt: Date;
}
 
const OrderSchema: Schema<IOrder> = new Schema(
    {
   user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: [{ productId: String, qty: Number, price: Number }],
    total: { type: Number, required: true },
    status: { type: String, enum: ["pending", "paid", "shipped", "cancelled"], default: "pending" },
  },
    { timestamps: true }
); 
export const OrderModel: Model<IOrder> = mongoose.model<IOrder>("Order", OrderSchema);