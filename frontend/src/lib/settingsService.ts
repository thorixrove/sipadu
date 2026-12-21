import type { MessageTemplate, TimingSettings } from '@/types/settings';
import { apiRequest } from './apiClient';

export const settingsService = {
    templates: (): Promise<MessageTemplate[]> => apiRequest<MessageTemplate[]>('/settings/templates'),

    saveTemplate: (key: string, body: string): Promise<MessageTemplate> =>
        apiRequest<MessageTemplate>(`/settings/templates/${key}`, { method: 'PATCH', body: { body } }),

    // Mengembalikan template ke isi bawaan.
    resetTemplate: (key: string): Promise<MessageTemplate> =>
        apiRequest<MessageTemplate>(`/settings/templates/${key}`, { method: 'DELETE' }),

    timing: (): Promise<TimingSettings> => apiRequest<TimingSettings>('/settings/timing'),

    saveTiming: (input: TimingSettings): Promise<TimingSettings> =>
        apiRequest<TimingSettings>('/settings/timing', { method: 'PATCH', body: input }),
};