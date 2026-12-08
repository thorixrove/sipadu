export interface PageMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface Paginated<T> {
    items: T[];
    meta: PageMeta;
}