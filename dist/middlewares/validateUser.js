"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
function validateUser(req, res, next) {
    const { name, email } = req.body;
    if (typeof name !== 'string' || name.trim().length < 2)
        return res.status(400).json({ error: 'name must be string ≥ 2 chars' });
    if (typeof email !== 'string' || !email.includes('@'))
        return res.status(400).json({ error: 'valid email is required' });
    next();
}
exports.default = validateUser;
//# sourceMappingURL=validateUser.js.map