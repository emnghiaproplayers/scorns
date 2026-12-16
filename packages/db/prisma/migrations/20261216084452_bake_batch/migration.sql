-- CreateEnum
CREATE TYPE "batch_status" AS ENUM ('PLANNED', 'BAKING', 'OUT', 'SOLD_OUT', 'CANCELLED');

-- CreateTable
CREATE TABLE "bake_batch" (
    "id" TEXT NOT NULL,
    "branch_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "reserved_qty" INTEGER NOT NULL DEFAULT 0,
    "sold_qty" INTEGER NOT NULL DEFAULT 0,
    "status" "batch_status" NOT NULL DEFAULT 'PLANNED',
    "scheduled_out_at" TIMESTAMP(3) NOT NULL,
    "out_at" TIMESTAMP(3),
    "early_reserve_from" TIMESTAMP(3) NOT NULL,
    "public_reserve_from" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bake_batch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bake_batch_branch_id_scheduled_out_at_idx" ON "bake_batch"("branch_id", "scheduled_out_at");

-- CreateIndex
CREATE INDEX "bake_batch_product_id_scheduled_out_at_idx" ON "bake_batch"("product_id", "scheduled_out_at");

-- AddForeignKey
ALTER TABLE "bake_batch" ADD CONSTRAINT "bake_batch_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bake_batch" ADD CONSTRAINT "bake_batch_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
