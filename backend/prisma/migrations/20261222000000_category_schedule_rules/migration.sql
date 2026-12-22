/*
Aturan jadwal per kategori petugas:
- shift_size : jumlah petugas yang berjaga setiap hari (bawaan 2)
- start_time : jam masuk (bawaan 08:00)
- end_time   : jam selesai (bawaan 16:00)
Kategori yang sudah ada otomatis memakai nilai bawaan (sama dengan aturan sebelumnya).
*/

ALTER TABLE "categories"
ADD COLUMN "shift_size" INTEGER NOT NULL DEFAULT 2,
ADD COLUMN "start_time" TEXT NOT NULL DEFAULT '08:00',
ADD COLUMN "end_time" TEXT NOT NULL DEFAULT '16:00';