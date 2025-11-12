import mongoose, { Document, Model } from "mongoose";
export interface IOrder extends Document {
    user: mongoose.Types.ObjectId;
    items: Array<{
        productId: string;
        qty: number;
        price: number;
    }>;
    total: number;
    status: "pending" | "paid" | "shipped" | "cancelled";
    createdAt: Date;
    updatedAt: Date;
}
export declare const OrderModel: Model<IOrder>;
//# sourceMappingURL=order.model.d.ts.map