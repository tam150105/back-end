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

export function requireDocOwnerOrRole<T extends mongoose.Document>(
  model: mongoose.Model<T>,
  idParam: string,
  ownerField: string,
  ...allowedRoles: Array<"admin" | "manager">
) {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
      const current = (req as any).user;            // { sub, email, role }
      if (!current) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const docId = req.params[idParam];
            if (!docId || !mongoose.isValidObjectId(docId)) {
        return res.status(400).json({ message: "Invalid id" });
      }
      const doc = await model.findById(docId).lean();
        if (!doc) {
        return res.status(404).json({ message: "Document not found" });
        }

        const isOwner = (doc as any)[ownerField]?.toString() === current.sub;
        const hasRole = allowedRoles.includes(current.role);
              if (!isOwner && !hasRole) {
        return res.status(403).json({ message: "Forbidden: not owner nor privileged role" });
      }  // optional: gắn doc để controller dùng lại, tránh query 2 lần
      (req as any)._doc = doc;
      next();


    }
    catch (err: any) {
      return res.status(500).json({ message: "Ownership check failed", error: err.message });
    }
}
}
