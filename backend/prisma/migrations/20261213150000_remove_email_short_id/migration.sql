/*
Perubahan:
1. Kolom "email" di tabel users dihapus. Username sekarang berisi email.
2. ID semua tabel jadi pendek: 12 karakter heksadesimal tanpa tanda strip.
3. ID lama (UUID 36 karakter) diubah otomatis. Relasi ikut berubah lewat ON UPDATE CASCADE.

Catatan: petugas lama yang belum punya email tetap memakai username lamanya (nomor HP).
Ubah username mereka ke email lewat menu edit petugas.
*/

-- 1. Username diisi email (jika ada), lalu kolom email dihapus
UPDATE "users"
SET
    "username" = lower("email")
WHERE
    "email" IS NOT NULL;

DROP INDEX IF EXISTS "users_email_key";

ALTER TABLE "users" DROP COLUMN "email";

-- 2. Default ID baru untuk baris yang dibuat setelah ini
ALTER TABLE "users"
ALTER COLUMN "id"
SET DEFAULT left(
    replace(
        (gen_random_uuid ())::text,
        '-'::text,
        ''::text
    ),
    12
);

ALTER TABLE "schedules"
ALTER COLUMN "id"
SET DEFAULT left(
    replace(
        (gen_random_uuid ())::text,
        '-'::text,
        ''::text
    ),
    12
);

ALTER TABLE "schedule_assignments"
ALTER COLUMN "id"
SET DEFAULT left(
    replace(
        (gen_random_uuid ())::text,
        '-'::text,
        ''::text
    ),
    12
);

ALTER TABLE "attendances"
ALTER COLUMN "id"
SET DEFAULT left(
    replace(
        (gen_random_uuid ())::text,
        '-'::text,
        ''::text
    ),
    12
);

ALTER TABLE "notification_logs"
ALTER COLUMN "id"
SET DEFAULT left(
    replace(
        (gen_random_uuid ())::text,
        '-'::text,
        ''::text
    ),
    12
);

-- 3. Pendekkan ID lama (kolom relasi ikut berubah otomatis)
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