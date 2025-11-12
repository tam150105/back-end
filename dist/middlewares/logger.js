"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = logger;
function logger(req, res, next) {
    const timestamp = new Date().toISOString();
    const method = req.method;
    const url = req.originalUrl;
    // Log cơ bản
    console.log(`[${timestamp}] ${method} ${url}`);
    // Log chi tiết cho POST requests (đặc biệt là tin nhắn)
    if (method === 'POST' && url.includes('/messages')) {
        console.log(`📨 Message Request Body:`, {
            conversationId: req.params.id,
            text: req.body.text,
            type: req.body.type,
            senderId: req.user?.sub
        });
    }
    // Log body cho các POST requests khác (trừ password)
    if (method === 'POST' && !url.includes('/auth/login') && !url.includes('/auth/register')) {
        const sanitizedBody = { ...req.body };
        if (sanitizedBody.password)
            delete sanitizedBody.password;
        if (sanitizedBody.passwordHash)
            delete sanitizedBody.passwordHash;
        console.log(`📝 Request Body:`, sanitizedBody);
    }
    next();
}
//# sourceMappingURL=logger.js.map