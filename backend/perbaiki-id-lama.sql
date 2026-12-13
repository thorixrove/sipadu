-- Memendekkan ID lama (UUID 36 karakter) menjadi 12 karakter tanpa strip.
-- Aman dijalankan berulang: hanya baris berpanjang 36 karakter yang diubah.
-- Relasi antar tabel ikut berubah otomatis (ON UPDATE CASCADE).
UPDATE "users"
SET
    "id" = left(replace("id", '-', ''), 12)
WHERE
    length("id") = 36;

UPDATE "schedules"
SET
    "id" = left(replace("id", '-', ''), 12)
WHERE
    length("id") = 36;

UPDATE "schedule_assignments"
SET
    "id" = left(replace("id", '-', ''), 12)
WHERE
    length("id") = 36;

UPDATE "attendances"
SET
    "id" = left(replace("id", '-', ''), 12)
WHERE
    length("id") = 36;

UPDATE "notification_logs"
SET
    "id" = left(replace("id", '-', ''), 12)
WHERE
    length("id") = 36;