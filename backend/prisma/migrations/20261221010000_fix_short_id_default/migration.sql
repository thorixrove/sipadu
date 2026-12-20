ALTER TABLE "schedules"
ALTER COLUMN "id"
SET DEFAULT "left" (
    replace(
        gen_random_uuid ()::text,
        '-'::text,
        ''::text
    ),
    12
);

ALTER TABLE "schedule_assignments"
ALTER COLUMN "id"
SET DEFAULT "left" (
    replace(
        gen_random_uuid ()::text,
        '-'::text,
        ''::text
    ),
    12
);

ALTER TABLE "attendances"
ALTER COLUMN "id"
SET DEFAULT "left" (
    replace(
        gen_random_uuid ()::text,
        '-'::text,
        ''::text
    ),
    12
);

ALTER TABLE "notification_logs"
ALTER COLUMN "id"
SET DEFAULT "left" (
    replace(
        gen_random_uuid ()::text,
        '-'::text,
        ''::text
    ),
    12
);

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