export declare const transporter: any;
export declare function testSmtpConnection(): Promise<{
    success: boolean;
    error?: string;
    details?: any;
}>;
export declare function sendOtpEmail(to: string, otp: string): Promise<any>;
//# sourceMappingURL=email.service.d.ts.map