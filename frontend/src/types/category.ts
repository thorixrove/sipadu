// Kategori petugas (PST, TESTEGA, POJOK STATISTIK, SATPAM, dst).
export interface CategoryRef {
    id: string;
    name: string;
}

export interface Category extends CategoryRef {
    petugasCount: number;
}