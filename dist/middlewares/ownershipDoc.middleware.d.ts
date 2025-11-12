import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
/**
 * Kiểm tra quyền theo document trong DB:
 * - Lấy doc theo :id param
 * - So sánh doc[ownerField] với currentUser.sub
 * - Nếu không phải owner thì phải có 1 trong các allowedRoles
 *
 * @param model         Mongoose model (vd: OrderModel)
 * @param idParam       Tên param chứa id (vd: "orderId")
 * @param ownerField    Trường owner trong doc (vd: "user")
 * @param allowedRoles  Vai trò được bypass ownership (vd: ["admin","manager"])
 */
export declare function requireDocOwnerOrRole<T extends mongoose.Document>(model: mongoose.Model<T>, idParam: string, ownerField: string, ...allowedRoles: Array<"admin" | "manager">): (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=ownershipDoc.middleware.d.ts.map