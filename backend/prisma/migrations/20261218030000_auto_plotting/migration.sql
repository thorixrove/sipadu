/*
Perubahan untuk plotting otomatis:
1. Jenis notifikasi JADWAL_PENGGANTI (ke petugas pengganti) dan PLOTTING_ADMIN (ke admin).
2. Kolom "auto_plotted": penugasan ini hasil plotting otomatis (pengganti petugas yang tidak konfirmasi).
3. Kolom "deadline_at": batas konfirmasi khusus untuk pengganti. Kosong = ikut aturan jadwal.
*/

ALTER TYPE "NotificationType" ADD VALUE 'JADWAL_PENGGANTI';

ALTER TYPE "NotificationType" ADD VALUE 'PLOTTING_ADMIN';

ALTER TABLE "schedule_assignments"
ADD COLUMN "auto_plotted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "deadline_at" TIMESTAMP(3);