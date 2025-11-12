import { Request, Response } from 'express';
export declare function sendOtp(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function verifyOtp(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function resendOtp(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=otp.controller.d.ts.map