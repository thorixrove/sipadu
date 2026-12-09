import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { StorageService, StoredFile } from './storage.service';

const CONTENT_TYPES: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
};

// Penyimpanan di disk. Dipakai saat pengembangan (di Render, disk tidak permanen, gunakan R2).
export class LocalStorageService extends StorageService {
    private readonly root: string;

    constructor(directory: string) {
        super();
        this.root = resolve(directory);
    }

    async save(key: string, data: Buffer): Promise<void> {
        const path = this.pathFor(key);
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, data);
    }

    async read(key: string): Promise<StoredFile | null> {
        try {
            const data = await readFile(this.pathFor(key));
            return { data, contentType: CONTENT_TYPES[extname(key)] ?? 'application/octet-stream' };
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
            throw error;
        }
    }

    async delete(key: string): Promise<void> {
        await rm(this.pathFor(key), { force: true });
    }

    // Mencegah key keluar dari folder penyimpanan (path traversal).
    private pathFor(key: string): string {
        const path = resolve(this.root, key);
        if (!path.startsWith(this.root + sep)) {
            throw new Error('Key penyimpanan tidak valid.');
        }
        return path;
    }
}