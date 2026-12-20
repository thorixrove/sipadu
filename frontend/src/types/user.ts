import type { CategoryRef } from './category';

export interface PublicUser {
    id: string;
    name: string;
    username: string;
    phone: string;
    isActive: boolean;
    mustChangePassword: boolean;
    category: CategoryRef | null
}

export interface CreatePetugasInput {
    name: string;
    phone: string;
    email: string;
    categoryId: string;
}

export interface CreatedPetugas {
    user: PublicUser;
    initialPassword: string;
    // Hasil pengiriman password awal ke WhatsApp petugas.
    whatsapp: 'TERKIRIM' | 'GAGAL';
}