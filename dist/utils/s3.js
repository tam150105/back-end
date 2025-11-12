"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.s3 = void 0;
exports.uploadBufferToS3 = uploadBufferToS3;
exports.getPresignedGetUrl = getPresignedGetUrl;
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
// 1) Resolve REGION an toàn, chấp nhận cả AWS_DEFAULT_REGION
function resolveAwsRegion() {
    const rawEnv = (process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "ap-southeast-1").trim();
    const candidate = rawEnv.toLowerCase();
    // Region hợp lệ chỉ gồm chữ số + dấu gạch ngang. Không được là URL hay chứa '.', '/', ':'
    const looksLikeUrl = /^(https?:)?\/\//i.test(candidate);
    const hasIllegalChars = /[\./:]/.test(candidate);
    const isValidShape = /^[a-z0-9-]+$/.test(candidate);
    if (looksLikeUrl || hasIllegalChars || !isValidShape) {
        const fallback = "ap-southeast-1";
        console.warn(`[S3] Invalid region value: "${rawEnv}". Fallback to "${fallback}". ` +
            'Expect region like "ap-southeast-1" (no dots/slashes/protocol).');
        return fallback;
    }
    return candidate;
}
// 2) Tuỳ chọn endpoint (ví dụ MinIO) qua S3_ENDPOINT
function resolveS3Endpoint() {
    const endpoint = (process.env.S3_ENDPOINT || "").trim();
    if (!endpoint)
        return undefined;
    return endpoint; // để AWS SDK quyết định hợp lệ; nếu có endpoint, ta sẽ bật forcePathStyle
}
// 3) Tuỳ chọn credentials (nếu không dùng Instance Role)
function resolveCredentials() {
    const accessKeyId = (process.env.AWS_ACCESS_KEY_ID || "").trim();
    const secretAccessKey = (process.env.AWS_SECRET_ACCESS_KEY || "").trim();
    if (accessKeyId && secretAccessKey)
        return { accessKeyId, secretAccessKey };
    return undefined; // để SDK tự lấy từ IAM Role/metadata
}
const region = resolveAwsRegion();
const endpoint = resolveS3Endpoint();
const credentials = resolveCredentials();
// Xây config một cách an toàn để không truyền "undefined" cho endpoint/credentials
const s3Config = { region };
if (endpoint) {
    s3Config.endpoint = endpoint;
    s3Config.forcePathStyle = true; // hữu ích cho MinIO/endpoint tuỳ chỉnh
}
if (credentials) {
    s3Config.credentials = credentials;
}
exports.s3 = new client_s3_1.S3Client(s3Config);
async function uploadBufferToS3(params) {
    const command = new client_s3_1.PutObjectCommand({
        Bucket: params.bucket,
        Key: params.key,
        Body: params.body,
        ContentType: params.contentType,
        ACL: params.acl,
    });
    await exports.s3.send(command);
}
async function getPresignedGetUrl(params) {
    const command = new client_s3_1.GetObjectCommand({ Bucket: params.bucket, Key: params.key });
    return (0, s3_request_presigner_1.getSignedUrl)(exports.s3, command, { expiresIn: params.expiresIn ?? 3600 });
}
//# sourceMappingURL=s3.js.map