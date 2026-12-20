import type { Paginated } from '@/types/common';
import type {
    ImportResult,
    PetugasListParams,
    ResetPasswordResult,
    UpdatePetugasInput,
} from '@/types/petugas';
import type { CreatedPetugas, CreatePetugasInput, PublicUser } from '@/types/user';
import { apiBlob, apiRequest } from './apiClient';
import { toQueryString } from './queryString';

export const userService = {
    create: (input: CreatePetugasInput): Promise<CreatedPetugas> =>
        apiRequest<CreatedPetugas>('/users', { method: 'POST', body: input }),

    // Maksimal 100 petugas per permintaan (batas backend). Dipakai untuk pilihan di form jadwal.
    list: (categoryId?: string): Promise<Paginated<PublicUser>> =>
        apiRequest<Paginated<PublicUser>>(`/users?${toQueryString({ limit: 100, categoryId })}`),

    // Daftar petugas per halaman, dengan pencarian dan filter kategori.
    listPage: (
        params: PetugasListParams,
        page: number,
        limit: number,
    ): Promise<Paginated<PublicUser>> =>
        apiRequest<Paginated<PublicUser>>(
            `/users?${toQueryString({
                search: params.search,
                categoryId: params.categoryId,
                page,
                limit,
            })}`,
        ),

    update: (id: string, input: UpdatePetugasInput): Promise<PublicUser> =>
        apiRequest<PublicUser>(`/users/${id}`, { method: 'PATCH', body: input }),

    remove: (id: string): Promise<{ message: string }> =>
        apiRequest<{ message: string }>(`/users/${id}`, { method: 'DELETE' }),

    resetPassword: (id: string): Promise<ResetPasswordResult> =>
        apiRequest<ResetPasswordResult>(`/users/${id}/reset-password`, { method: 'POST' }),

    importExcel: (file: File, categoryId: string): Promise<ImportResult> => {
        const form = new FormData();
        form.append('categoryId', categoryId);
        form.append('file', file);
        return apiRequest<ImportResult>('/users/import', { method: 'POST', body: form });
    },

    importTemplate: (): Promise<Blob> => apiBlob('/users/import/template'),

    exportExcel: (params: PetugasListParams): Promise<Blob> =>
        apiBlob(
            `/users/export?${toQueryString({
                search: params.search,
                categoryId: params.categoryId,
            })}`,
        ),
};