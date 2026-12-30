-- CreateTable
CREATE TABLE "recipe" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "yield_qty" INTEGER NOT NULL,
    "packaging_cost_vnd" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recipe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recipe_item" (
    "id" TEXT NOT NULL,
    "recipe_id" TEXT NOT NULL,
    "ingredient_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "waste_percent" INTEGER NOT NULL DEFAULT 0,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "recipe_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "recipe_product_id_key" ON "recipe"("product_id");

-- CreateIndex
CREATE INDEX "recipe_item_ingredient_id_idx" ON "recipe_item"("ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "recipe_item_recipe_id_ingredient_id_key" ON "recipe_item"("recipe_id", "ingredient_id");

-- AddForeignKey
ALTER TABLE "recipe" ADD CONSTRAINT "recipe_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recipe_item" ADD CONSTRAINT "recipe_item_recipe_id_fkey" FOREIGN KEY ("recipe_id") REFERENCES "recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recipe_item" ADD CONSTRAINT "recipe_item_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "ingredient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- A batch that makes nothing, or a line that uses nothing, would break the cost per piece.
ALTER TABLE "recipe"
  ADD CONSTRAINT "recipe_numbers" CHECK ("yield_qty" > 0 AND "packaging_cost_vnd" >= 0);
ALTER TABLE "recipe_item"
  ADD CONSTRAINT "recipe_item_numbers" CHECK ("quantity" > 0 AND "waste_percent" BETWEEN 0 AND 100);
