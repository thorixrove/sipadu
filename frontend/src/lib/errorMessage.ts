import { ApiError } from './apiClient';

export function errorMessage(caught: unknown): string {
    return caught instanceof ApiError ? caught.message : 'Terjadi kesalahan. Silakan coba lagi.';
}