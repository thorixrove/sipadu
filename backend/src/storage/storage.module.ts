import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LocalStorageService } from './local-storage.service';
import { R2StorageService } from './r2-storage.service';
import { StorageService } from './storage.service';

function createStorage(config: ConfigService): StorageService {
    const driver = config.get<string>('STORAGE_DRIVER') ?? 'local';

    if (driver === 'r2') {
        const required = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET'];
        const missing = required.filter((name) => !config.get<string>(name));
        if (missing.length > 0) {
            throw new Error(`STORAGE_DRIVER=r2 membutuhkan variabel: ${missing.join(', ')}`);
        }
        return new R2StorageService({
            accountId: config.getOrThrow<string>('R2_ACCOUNT_ID'),
            accessKeyId: config.getOrThrow<string>('R2_ACCESS_KEY_ID'),
            secretAccessKey: config.getOrThrow<string>('R2_SECRET_ACCESS_KEY'),
            bucket: config.getOrThrow<string>('R2_BUCKET'),
        });
    }

    if (driver !== 'local') {
        throw new Error('STORAGE_DRIVER harus "local" atau "r2".');
    }
    return new LocalStorageService(config.get<string>('STORAGE_LOCAL_DIR') ?? './uploads');
}

@Module({
    providers: [{ provide: StorageService, inject: [ConfigService], useFactory: createStorage }],
    exports: [StorageService],
})
export class StorageModule { }