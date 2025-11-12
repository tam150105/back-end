"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseIntSafe = parseIntSafe;
exports.parsePagination = parsePagination;
exports.buildUserFilter = buildUserFilter;
function parseIntSafe(v, def) {
    const n = parseInt(String(v ?? ""), 10);
    return isNaN(n) ? def : n;
}
function parsePagination(query) {
    const page = parseIntSafe(query.page, 1);
    const limit = Math.min(parseIntSafe(query.limit, 10), 100); // chặn limit quá lớn
    const sortBy = query.sortBy || "createdAt"; // field hợp lệ
    const order = (query.order || "desc").toLowerCase() === "asc" ? 1 : -1;
    return { page, limit, sort: { [sortBy]: order } };
}
function buildUserFilter(query) {
    const filter = {};
    if (query.email) {
        filter.email = String(query.email).toLowerCase().trim();
    }
    if (query.q) { // search theo name/email (case-insensitive)
        const q = String(query.q).trim();
        filter.$or = [
            { name: { $regex: q, $options: "i" } },
            { email: { $regex: q, $options: "i" } }
        ];
    }
    // Lọc theo khoảng thời gian (tuỳ chọn)
    if (query.from || query.to) {
        filter.createdAt = {};
        if (query.from)
            filter.createdAt.$gte = new Date(query.from);
        if (query.to)
            filter.createdAt.$lte = new Date(query.to);
    }
    return filter;
}
//# sourceMappingURL=query.js.map