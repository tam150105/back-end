import bcrypt from 'bcryptjs';
const SALT_ROUNDS = 10;
export async function hashPassword(params:string) {
    return bcrypt.hash(params, SALT_ROUNDS);

    
}
export async function comparePassword(params:string, hash:string) {
    return bcrypt.compare(params, hash);
}