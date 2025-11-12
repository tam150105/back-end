export function parseIntSafe(v: any, def: number) {
    const n = parseInt(String(v ?? ""), 10);
    return isNaN(n) ? def : n;
    
}
 export function parsePagination(query: any) {
    const page = parseIntSafe(query.page, 1);
  const limit = Math.min(parseIntSafe(query.limit, 10), 100); // chặn limit quá lớn
  const sortBy = (query.sortBy as string) || "createdAt";     // field hợp lệ
  const order  = ((query.order as string) || "desc").toLowerCase() === "asc" ? 1 : -1;
  return { page, limit, sort: { [sortBy]: order } };
}
  export function buildUserFilter(query: any) {
  const filter: any = {};
  if (query.email) {
    filter.email = String(query.email).toLowerCase().trim();
  }
  if (query.q) { // search theo name/email (case-insensitive)
    const q = String(query.q).trim();
    filter.$or = [
      { name:  { $regex: q, $options: "i" } },
      { email: { $regex: q, $options: "i" } }
    ];
  }
  // Lọc theo khoảng thời gian (tuỳ chọn)
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from as string);
    if (query.to)   filter.createdAt.$lte = new Date(query.to as string);
  }
  return filter;
}

