"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateEmail = validateEmail;
function validateEmail(req, res, next) {
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ error: 'email is required' });
    }
    const allowedDomains = ["gmail.com", "outlook.com", "yahoo.com"];
    const domain = email.split("@")[1];
    if (!domain || !allowedDomains.includes(domain)) {
        return res.status(400).json({ error: "Email must end with gmail.com, outlook.com, or yahoo.com" });
    }
    next();
}
//# sourceMappingURL=validateEmail.js.map