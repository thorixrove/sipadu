/*
Pengaturan aplikasi yang bisa diubah admin (tanpa mengubah kode):
- template pesan WhatsApp (kunci "template.<NAMA>")
- waktu konfirmasi/plotting (kunci "confirm_deadline_minutes" dan "replacement_confirm_minutes")
Baris yang tidak ada berarti memakai nilai bawaan di kode.
*/

CREATE TABLE "app_settings" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("key")
);