import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
/**
 * Cho phép nếu:
 *  - user là chủ sở hữu (req.user.sub === req.params.userId), hoặc
 *  - user có 1 trong các role cho phép
 */
export function requireSelfOrRoles(
  idParam: string, // tên param chứa userId, ví dụ "userId"
  ...allowed: Array<"admin" | "manager">
) {
    return (req: Request, res: Response, next: NextFunction) => {
        const current = (req as any).user; // gán ở authMiddleware sau khi verify JWT
        if (!current) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const targetId = req.params[idParam];
        if(!targetId || !mongoose.isValidObjectId(targetId)) {
            return res.status(400).json({ message: "Invalid target user id" });
        }
    const isOwner = String(current.sub) === String(targetId);
    const hasRole = allowed.includes(current.role); 
    if (!isOwner && !hasRole) {
        return res.status(403).json({ message: "Forbidden" });
    }
    next();

   };
}