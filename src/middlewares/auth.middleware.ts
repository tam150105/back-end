    import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt";

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    console.log("Auth header:", req.headers.authorization);
    console.log("Request URL:", req.url);
    console.log("Request method:", req.method);

    const auth = req.headers.authorization || "";
    const [, token] = auth.split(" ");
    console.log("Token:", token);

    if (!token) {
      console.log("No token provided");
      return res.status(401).json({ message: "No token provided" });
    }
    
    const payload = verifyAccessToken(token); // dùng cùng secret với utils/jwt.ts
    console.log("Decoded payload:", payload);
    (req as any).user = payload;

    next();
  } catch (err: any) {
    console.log("Auth error:", err.message);
    return res.status(403).json({ message: "Unauthorized", error: err.message });
  }
};
      