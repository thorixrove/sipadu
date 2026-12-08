import type { Paginated } from '@/types/common';
import type { CreatedPetugas, CreatePetugasInput, PublicUser } from '@/types/user';
import { apiRequest } from './apiClient';

export const userService = {
    create: (input: CreatePetugasInput): Promise<CreatedPetugas> => apiRequest<CreatedPetugas>('/users', { method: 'POST', body: input }),

    // Maksimal 100 petugas per permintaan (batas backend).
    list: (): Promise<Paginated<PublicUser>> => apiRequest<Paginated<PublicUser>>('/users?limit=100'),
}