/*
Perbaikan: database belum punya kolom schedules.category_id dan beberapa pengaturan lain
(migrasi 20261218010000_schedule_per_category tercatat selesai tetapi isinya tidak sampai ke database).

Jadwal lama (jika ada) dimasukkan ke kategori pertama. Pastikan sudah ada minimal satu kategori
bila tabel schedules berisi data; kalau tidak, migrasi ini berhenti dan tidak mengubah apa pun.
*/

-- 1. Kolom kategori di jadwal: isi dulu, baru dijadikan wajib
ALTER TABLE "schedules" ADD COLUMN "category_id" TEXT;

UPDATE "schedules"
SET
    "category_id" = (
        SELECT "id"
        FROM "categories"
        ORDER BY "id"
        LIMIT 1
    );

ALTER TABLE "schedules" ALTER COLUMN "category_id" SET NOT NULL;

-- 2. Satu jadwal per tanggal per kategori (sebelumnya satu per tanggal)
DROP INDEX "schedules_date_key";

CREATE INDEX "schedules_category_id_idx" ON "schedules" ("category_id");

CREATE UNIQUE INDEX "schedules_date_category_id_key" ON "schedules" ("date", "category_id");

ALTER TABLE "schedules"
ADD CONSTRAINT "schedules_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 3. ID baru dibuat database (aplikasi tidak membuat ID sendiri lagi)
ALTER TABLE "categories"
ALTER COLUMN "id"
SET DEFAULT "left" (
    replace(
        gen_random_uuid ()::text,
        '-'::text,
        ''::text
    ),
    12
);

ALTER TABLE "users"
ALTER COLUMN "id"
SET DEFAULT "left" (
    replace(
        gen_random_uuid ()::text,
        '-'::text,
        ''::text
    ),
    12
);