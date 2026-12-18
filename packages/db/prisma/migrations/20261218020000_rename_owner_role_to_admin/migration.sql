-- Rename the value in place, so accounts that hold it keep it. Prisma's generated diff would
-- recreate the type instead, which fails for rows still using the old value.
ALTER TYPE "user_role" RENAME VALUE 'OWNER' TO 'ADMIN';
