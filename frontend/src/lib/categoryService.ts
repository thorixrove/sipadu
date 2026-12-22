import type { Category, CategoryInput } from '@/types/category';
import { apiRequest } from './apiClient';

export const categoryService = {
    list: (): Promise<Category[]> => apiRequest<Category[]>('/categories'),

    create: (input: CategoryInput): Promise<Category> =>
        apiRequest<Category>('/categories', { method: 'POST', body: input }),

    update: (id: string, input: CategoryInput): Promise<Category> =>
        apiRequest<Category>(`/categories/${id}`, { method: 'PATCH', body: input }),

    remove: (id: string): Promise<{ message: string }> =>
        apiRequest<{ message: string }>(`/categories/${id}`, { method: 'DELETE' }),
};