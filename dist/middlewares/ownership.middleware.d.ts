import { Request, Response, NextFunction } from "express";
/**
 * Cho phép nếu:
 *  - user là chủ sở hữu (req.user.sub === req.params.userId), hoặc
 *  - user có 1 trong các role cho phép
 */
export declare function requireSelfOrRoles(idParam: string, // tên param chứa userId, ví dụ "userId"
...allowed: Array<"admin" | "manager">): (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
//# sourceMappingURL=ownership.middleware.d.ts.map