import { Request, Response } from "express";
export declare function initiateCall(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
export declare function getCallHistory(req: Request, res: Response): Promise<void>;
export declare function endCall(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=calls.controller.d.ts.map