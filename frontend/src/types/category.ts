// Kategori petugas (PST, TESTEGA, POJOK STATISTIK, SATPAM, dst).
export interface CategoryRef {
    id: string;
    name: string;
}

export interface Category extends CategoryRef {
    petugasCount: number;
    // Aturan jadwal kategori ini (berlaku untuk jadwal yang dibuat sesudah diubah).
    shiftSize: number;
    startTime: string;
    endTime: string;
    confirmBeforeMinutes: number;
    opensBeforeMinutes: number;
    deadlineAfterMinutes: number;
    remindBeforeMinutes: number;
}

// Isian untuk menambah atau mengubah kategori.
export interface CategoryInput {
    name: string;
    shiftSize: number;
    startTime: string;
    endTime: string;
    confirmBeforeMinutes: number;
    opensBeforeMinutes: number;
    deadlineAfterMinutes: number;
    remindBeforeMinutes: number;
}