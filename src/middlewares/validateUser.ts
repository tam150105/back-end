import { Request, Response, NextFunction } from 'express';
function validateUser(req: Request, res: Response, next: NextFunction) {
    const { name, email } = req.body;
    if (typeof name !== 'string' || name.trim().length < 2)
        return res.status(400).json({ error: 'name must be string ≥ 2 chars' });
    if (typeof email !== 'string' || !email.includes('@'))
        return res.status(400).json({ error: 'valid email is required' });
    next();
}
export default validateUser;