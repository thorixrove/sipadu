ALTER TABLE "categories"
ADD COLUMN "confirm_before_minutes" INTEGER NOT NULL DEFAULT 180,
ADD COLUMN "opens_before_minutes" INTEGER NOT NULL DEFAULT 60,
ADD COLUMN "deadline_after_minutes" INTEGER NOT NULL DEFAULT 180,
ADD COLUMN "remind_before_minutes" INTEGER NOT NULL DEFAULT 240;