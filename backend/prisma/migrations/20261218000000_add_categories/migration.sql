/*
Perubahan:
1. Tabel baru "categories" (kategori petugas: PST, TESTEGA, POJOK STATISTIK, SATPAM, dst).
2. Kolom "category_id" di tabel users. Akun ADMIN tidak punya kategori (nilainya kosong).
3. Petugas yang sudah ada otomatis dimasukkan ke kategori TESTEGA.
Ubah lewat menu edit petugas bila ada yang berbeda.
*/

-- 1. Tabel kategori
CREATE TABLE "categories" (
    "id" TEXT NOT NULL DEFAULT left(
        replace(
            (gen_random_uuid ())::text,
            '-'::text,
            ''::text
        ),
        12
    ),
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "categories_name_key" ON "categories" ("name");

-- 2. Kolom kategori pada users
ALTER TABLE "users" ADD COLUMN "category_id" TEXT;

CREATE INDEX "users_category_id_idx" ON "users" ("category_id");

ALTER TABLE "users"
ADD CONSTRAINT "users_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 3. Kategori awal, lalu petugas lama masuk ke TESTEGA
INSERT INTO
    "categories" ("name")
VALUES ('PST'),
    ('TESTEGA'),
    ('POJOK STATISTIK'),
    ('SATPAM');

UPDATE "users"
SET
    "category_id" = (
        SELECT "id"
        FROM "categories"
        WHERE
            "name" = 'TESTEGA'
    )
WHERE
    "role" = 'PETUGAS';