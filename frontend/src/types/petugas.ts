import type { PublicUser } from './user';

export interface PetugasListParams {
    search: string;
    categoryId: string;
}

export interface UpdatePetugasInput {
    name: string;
    phone: string;
    email: string;
    categoryId: string;
    isActive: boolean;
}

export interface ResetPasswordResult {
    initialPassword: string;
    // Hasil pengiriman password baru ke WhatsApp petugas.
    whatsapp: 'TERKIRIM' | 'GAGAL';
}

export interface ImportResult {
    totalRows: number;
    created: number;
    failed: { row: number; reason: string }[];
    whatsapp: 'DIPROSES' | 'TIDAK_ADA';
}

// Dipakai tabel untuk menampilkan akun yang password-nya baru dibuat/di-reset.
export interface PetugasCredentials {
    user: Pick<PublicUser, 'name' | 'username'>;
    initialPassword: string;
    whatsapp: 'TERKIRIM' | 'GAGAL';
}