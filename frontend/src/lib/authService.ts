import type { AuthProfile, LoginResult } from '@/types/auth';
import { apiRequest } from './apiClient';
import { tokenStorage } from './tokenStorage';

export const authService = {
    async login(username: string, password: string): Promise<LoginResult> {
        const result = await apiRequest<LoginResult>('/auth/login', {
            method: 'POST',
            body: { username, password },
            auth: false,
        });
        tokenStorage.save(result.accessToken, result.user);
        return result;
    },

    getProfile: (): Promise<AuthProfile> => apiRequest<AuthProfile>('/auth/me'),

    changePassword: (currentPassword: string, newPassword: string): Promise<{ message: string }> =>
        apiRequest<{ message: string }>('/auth/change-password', {
            method: 'POST',
            body: { currentPassword, newPassword },
        }),

    logout(): void {
        tokenStorage.clear();
    },
};