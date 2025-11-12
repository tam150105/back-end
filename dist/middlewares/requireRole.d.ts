import { Request, Response, NextFunction } from "express";
export declare function requireRole(...roles: Array<"user" | "admin" | "manager">): (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
//# sourceMappingURL=requireRole.d.ts.map