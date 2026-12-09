export interface StoredFile {
    data: Buffer;
    contentType: string;
}

// Kontrak penyimpanan file (foto bukti hadir). Implementasi: disk lokal atau Cloudflare R2.
export abstract class StorageService {
    abstract save(key: string, data: Buffer, contentType: string): Promise<void>;
    abstract read(key: string): Promise<StoredFile | null>;
    abstract delete(key: string): Promise<void>;
}