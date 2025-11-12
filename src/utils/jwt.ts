import jwt, { type Secret, type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export type AppJwtPayload = {
  sub: string;
  email: string;
  role?: 'user' | 'admin' | 'manager';
};

export function signAccessToken(payload: AppJwtPayload) {
  const options = { expiresIn: env.ACCESS_EXPIRES as unknown as string | number } as SignOptions;
  return jwt.sign(payload, env.ACCESS_SECRET as Secret, options);
}

export function signRefreshToken(payload: AppJwtPayload) {
  const { sub, role, email } = payload;
  const options = { expiresIn: env.REFRESH_EXPIRES as unknown as string | number } as SignOptions;
  return jwt.sign({ sub, email, role }, env.REFRESH_SECRET as Secret, options);
}

export function verifyAccessToken(token: string): AppJwtPayload {
  return jwt.verify(token, env.ACCESS_SECRET as Secret) as AppJwtPayload;
}

export function verifyRefreshToken(token: string): AppJwtPayload {
  return jwt.verify(token, env.REFRESH_SECRET as Secret) as AppJwtPayload;
}
