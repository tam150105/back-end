import { Request, Response, NextFunction } from "express";
export declare function requireRoles(...allowed: Array<"user" | "admin" | "manager">): (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
//# sourceMappingURL=role.middlewares.d.ts.map