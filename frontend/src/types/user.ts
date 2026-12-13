export interface PublicUser {
    id: string;
    name: string;
    username: string;
    phone: string;
    email: string | null;
    isActive: boolean;
    mustChangePassword: boolean;
}

export interface CreatePetugasInput {
    name: string;
    phone: string;
    email?: string;
}

export interface CreatedPetugas {
    user: PublicUser;
    initialPassword: string;
    // Hasil pengiriman password awal ke WhatsApp petugas.
    whatsapp: 'TERKIRIM' | 'GAGAL';
}