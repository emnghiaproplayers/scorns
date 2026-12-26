-- CreateEnum
CREATE TYPE "ingredient_unit" AS ENUM ('G', 'ML', 'PCS');

-- CreateTable
CREATE TABLE "ingredient" (
    "id" TEXT NOT NULL,
    "name" JSONB NOT NULL,
    "unit" "ingredient_unit" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ingredient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingredient_price" (
    "id" TEXT NOT NULL,
    "ingredient_id" TEXT NOT NULL,
    "pack_price_vnd" INTEGER NOT NULL,
    "pack_size" INTEGER NOT NULL,
    "effective_from" DATE NOT NULL,
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ingredient_price_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ingredient_price_ingredient_id_effective_from_created_at_idx" ON "ingredient_price"("ingredient_id", "effective_from", "created_at");

-- CreateIndex
CREATE INDEX "ingredient_price_created_by_id_idx" ON "ingredient_price"("created_by_id");

-- AddForeignKey
ALTER TABLE "ingredient_price" ADD CONSTRAINT "ingredient_price_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredient_price" ADD CONSTRAINT "ingredient_price_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- A price of nothing, or a pack that holds nothing, would break the unit price.
ALTER TABLE "ingredient_price"
  ADD CONSTRAINT "ingredient_price_positive" CHECK ("pack_price_vnd" > 0 AND "pack_size" > 0);
