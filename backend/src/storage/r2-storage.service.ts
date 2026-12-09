import {
    DeleteObjectCommand,
    GetObjectCommand,
    PutObjectCommand,
    S3Client,
} from '@aws-sdk/client-s3';
import { StorageService, StoredFile } from './storage.service';

export interface R2Options {
    accountId: string;
    accessKeyId: string;
    secretAccessKey: string;
    bucket: string;
}

// Penyimpanan di Cloudflare R2 (kompatibel S3). Bucket bersifat privat; foto dibaca lewat backend.
export class R2StorageService extends StorageService {
    private readonly client: S3Client;
    private readonly bucket: string;

    constructor(options: R2Options) {
        super();
        this.bucket = options.bucket;
        this.client = new S3Client({
            region: 'auto',
            endpoint: `https://${options.accountId}.r2.cloudflarestorage.com`,
            credentials: {
                accessKeyId: options.accessKeyId,
                secretAccessKey: options.secretAccessKey,
            },
        });
    }

    async save(key: string, data: Buffer, contentType: string): Promise<void> {
        await this.client.send(
            new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: data, ContentType: contentType }),
        );
    }

    async read(key: string): Promise<StoredFile | null> {
        try {
            const result = await this.client.send(
                new GetObjectCommand({ Bucket: this.bucket, Key: key }),
            );
            if (!result.Body) return null;
            return {
                data: Buffer.from(await result.Body.transformToByteArray()),
                contentType: result.ContentType ?? 'application/octet-stream',
            };
        } catch (error) {
            if ((error as { name?: string }).name === 'NoSuchKey') return null;
            throw error;
        }
    }

    async delete(key: string): Promise<void> {
        await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
    }
}