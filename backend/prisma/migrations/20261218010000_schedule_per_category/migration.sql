/*
Perubahan: jadwal sekarang dimiliki satu kategori petugas.
- Kolom "category_id" di tabel schedules.
- Aturan unik "satu jadwal per tanggal" menjadi "satu jadwal per tanggal untuk tiap kategori".
- Jadwal yang sudah ada otomatis masuk kategori TESTEGA (sama dengan petugas lama pada migrasi sebelumnya).
*/

ALTER TABLE "schedules" ADD COLUMN "category_id" TEXT;

UPDATE "schedules"
SET
    "category_id" = COALESCE(
        (
            SELECT "id"
            FROM "categories"
            WHERE
                "name" = 'TESTEGA'
        ),
        (
            SELECT "id"
            FROM "categories"
            ORDER BY "created_at"
            LIMIT 1
        )
    );

ALTER TABLE "schedules" ALTER COLUMN "category_id" SET NOT NULL;

DROP INDEX "schedules_date_key";

CREATE UNIQUE INDEX "schedules_date_category_id_key" ON "schedules" ("date", "category_id");

CREATE INDEX "schedules_category_id_idx" ON "schedules" ("category_id");

ALTER TABLE "schedules"
ADD CONSTRAINT "schedules_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;