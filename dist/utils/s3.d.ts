import { S3Client } from "@aws-sdk/client-s3";
export declare const s3: S3Client;
export declare function uploadBufferToS3(params: {
    bucket: string;
    key: string;
    body: Buffer;
    contentType: string;
    acl?: "private" | "public-read";
}): Promise<void>;
export declare function getPresignedGetUrl(params: {
    bucket: string;
    key: string;
    expiresIn?: number;
}): Promise<string>;
//# sourceMappingURL=s3.d.ts.map