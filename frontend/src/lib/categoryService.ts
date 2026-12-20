import type { Category } from '@/types/category';
import { apiRequest } from './apiClient';

export const categoryService = {
    list: (): Promise<Category[]> => apiRequest<Category[]>('/categories'),

    create: (name: string): Promise<Category> =>
        apiRequest<Category>('/categories', { method: 'POST', body: { name } }),

    remove: (id: string): Promise<{ message: string }> =>
        apiRequest<{ message: string }>(`/categories/${id}`, { method: 'DELETE' }),
};