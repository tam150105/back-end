import { Request,Response,NextFunction } from "express";
import { verifyAccessToken, AppJwtPayload } from "../utils/jwt";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "supersecret";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    if(!authHeader?.startsWith('Bearer ')){ {
    return res.status(401).json({ message: "Authorization header missing or invalid" });
    }
    }
    const token = authHeader.split(' ')[1];
    try{
        const payLoad = verifyAccessToken(token ?? '');
          console.log("Decoded token payload:", payLoad); // 👉 log ra đây

        (req as Request & { user?: AppJwtPayload }).user = payLoad; 
console.log("Decoded token payload:", payLoad);
        next();
    }catch (err: any) {
  if (err.name === "TokenExpiredError") {
    return res.status(401).json({ message: "Token expired" });
  }
  return res.status(401).json({ message: "Invalid token" });
}
}
