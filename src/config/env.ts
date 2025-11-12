import dotenv from 'dotenv';
dotenv.config();

export const env = {
  ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || '',
  REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || '',
  ACCESS_EXPIRES: process.env.JWT_ACCESS_EXPIRES || '15m',
  REFRESH_EXPIRES: process.env.JWT_REFRESH_EXPIRES || '7d',
  
// email
  EMAIL_HOST: process.env.EMAIL_HOST || '',
  EMAIL_PORT: Number(process.env.EMAIL_PORT || 587),
  EMAIL_USER: process.env.EMAIL_USER || '',
  EMAIL_PASS: process.env.EMAIL_PASS || '',
  EMAIL_FROM: process.env.EMAIL_FROM || '',

};

if (!env.ACCESS_SECRET || !env.REFRESH_SECRET) {
  throw new Error('Missing JWT secrets in .env');
}

// Validate email configuration
if (!env.EMAIL_HOST || !env.EMAIL_USER || !env.EMAIL_PASS || !env.EMAIL_FROM) {
  console.warn('⚠️ Email configuration incomplete. Please check your .env file for:');
  if (!env.EMAIL_HOST) console.warn('  - EMAIL_HOST');
  if (!env.EMAIL_USER) console.warn('  - EMAIL_USER');
  if (!env.EMAIL_PASS) console.warn('  - EMAIL_PASS');
  if (!env.EMAIL_FROM) console.warn('  - EMAIL_FROM');
}
