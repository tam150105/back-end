export type AppJwtPayload = {
    sub: string;
    email: string;
    role?: 'user' | 'admin' | 'manager';
};
export declare function signAccessToken(payload: AppJwtPayload): string;
export declare function signRefreshToken(payload: AppJwtPayload): string;
export declare function verifyAccessToken(token: string): AppJwtPayload;
export declare function verifyRefreshToken(token: string): AppJwtPayload;
//# sourceMappingURL=jwt.d.ts.map