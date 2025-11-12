import { Request, Response, NextFunction } from "express";

export function requireRoles(...allowed: Array<"user" | "admin" | "manager">) {
    return (req: Request, res: Response, next: NextFunction) => {
    const role = (req as any).user?.role; // gán ở authMiddleware sau khi verify JWT
    if (!role) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    if (!allowed.includes(role)) {
    const role = (req as any).user?.role; // gán ở authMiddleware sau khi verify JWT
    }

    next();
}

}
