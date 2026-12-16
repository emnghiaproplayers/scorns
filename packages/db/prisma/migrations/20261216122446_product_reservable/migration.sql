-- AlterTable
ALTER TABLE "product" ADD COLUMN     "bake_minutes" INTEGER,
ADD COLUMN     "reservable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "shelf_life_hours" INTEGER;
