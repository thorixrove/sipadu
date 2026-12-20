-- AlterTable
ALTER TABLE "attendances" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "categories" ALTER COLUMN "id" SET DEFAULT "left"(replace(gen_random_uuid()::text, '-'::text, ''::text), 12);

-- AlterTable
ALTER TABLE "notification_logs" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "schedule_assignments" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "schedules" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "id" SET DEFAULT "left"(replace(gen_random_uuid()::text, '-'::text, ''::text), 12);
