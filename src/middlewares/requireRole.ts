import { Request, Response, NextFunction } from "express";


export function requireRole(...roles: Array<"user" | "admin" | "manager">) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as Request & { user?: { role: string } }).user;
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if(!roles.includes(user.role as "user" | "admin" | "manager")) {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  
}
}