/*
Perubahan:
1. Jenis notifikasi baru IZIN_ADMIN (pesan ke admin saat petugas mengajukan izin).
2. Kolom "replacement_id" pada schedule_assignments: usulan pengganti dari petugas yang izin.
Bila akun yang diusulkan dihapus, usulannya otomatis dikosongkan.
*/

ALTER TYPE "NotificationType" ADD VALUE 'IZIN_ADMIN';

ALTER TABLE "schedule_assignments" ADD COLUMN "replacement_id" TEXT;

ALTER TABLE "schedule_assignments"
ADD CONSTRAINT "schedule_assignments_replacement_id_fkey" FOREIGN KEY ("replacement_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE;