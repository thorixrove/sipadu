export interface TemplateVariable {
    name: string;
    description: string;
    // Contoh nilai untuk pratinjau.
    example: string;
}

export interface MessageTemplate {
    key: string;
    label: string;
    description: string;
    body: string;
    defaultBody: string;
    // true bila isinya sudah diubah dari bawaan.
    customized: boolean;
    variables: TemplateVariable[];
    // Variabel yang wajib ada di isi template.
    required: string[];
}

export interface TimingSettings {
    confirmDeadlineMinutes: number;
    replacementConfirmMinutes: number;
}

// Batas isian (sama dengan aturan di server).
export const TIMING_LIMITS = {
    confirmDeadline: { min: 30, max: 480 },
    replacementConfirm: { min: 10, max: 240 },
} as const;