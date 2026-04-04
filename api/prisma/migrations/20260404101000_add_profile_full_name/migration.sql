ALTER TABLE "profiles"
ADD COLUMN IF NOT EXISTS "fullName" VARCHAR(120);

UPDATE "profiles" AS p
SET "fullName" = u."username"
FROM "users" AS u
WHERE p."userId" = u."id"
	AND (p."fullName" IS NULL OR BTRIM(p."fullName") = '');
