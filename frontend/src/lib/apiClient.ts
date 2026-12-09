import type { ApiFailure, ApiSuccess } from '@/types/api';
import { LOGIN_PATH } from './routes';
import { tokenStorage } from './tokenStorage';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

interface RequestOptions {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    // false untuk endpoint publik (misalnya login).
    auth?: boolean;
}

function toMessage(failure: Partial<ApiFailure> | null): string {
    if (!failure?.message) return 'Terjadi kesalahan. Silakan coba lagi.';
    return Array.isArray(failure.message) ? failure.message.join(' ') : failure.message;
}

// Satu-satunya pintu keluar ke backend. Semua pemanggilan API wajib lewat fungsi ini.
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, auth = true } = options;

    const headers: Record<string, string> = {};
    const isForm = body instanceof FormData
    if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
    const token = tokenStorage.getToken();
    if (auth && token) headers.Authorization = `Bearer ${token}`;

    let response: Response;
    try {
        response = await fetch(`${API_URL}${path}`, {
            method,
            headers,
            body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
        });
    } catch {
        throw new ApiError(0, 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    }

    const json = (await response.json().catch(() => null)) as ApiSuccess<T> | ApiFailure | null;

    if (!response.ok) {
        // Sesi habis atau token tidak sah: bersihkan dan kembali ke halaman login.
        if (response.status === 401 && auth) {
            tokenStorage.clear();
            window.location.replace(LOGIN_PATH);
        }
        throw new ApiError(response.status, toMessage(json as ApiFailure | null));
    }

    return (json as ApiSuccess<T>).data;
}

// Mengambil file (misalnya foto bukti hadir) yang dilindungi token.
export async function apiBlob(path: string): Promise<Blob> {
    const token = tokenStorage.getToken()

    let response: Response
    try {
        response = await fetch(`${API_URL}${path}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        })
    } catch (error) {
        throw new ApiError(0, 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    }

    if (!response.ok) {
        if (response.status === 401) {
            tokenStorage.clear()
            window.location.replace(LOGIN_PATH)
        }
        throw new ApiError(response.status, 'File tidak dapat dimuat.')
    }
    return response.blob()
}