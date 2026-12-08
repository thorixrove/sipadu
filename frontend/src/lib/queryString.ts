type QueryValue = string | number | undefined | null;

// Menyusun query string, nilai kosong diabaikan.
export function toQueryString(params: Record<string, QueryValue>): string {
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== '') {
            search.set(key, String(value))
        }
    }
    return search.toString()
}