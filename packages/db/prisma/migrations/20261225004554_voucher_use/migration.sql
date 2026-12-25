-- AlterTable
ALTER TABLE "order" ADD COLUMN     "used_voucher_id" TEXT;

-- CreateIndex
CREATE INDEX "order_used_voucher_id_idx" ON "order"("used_voucher_id");

-- AddForeignKey
ALTER TABLE "order" ADD CONSTRAINT "order_used_voucher_id_fkey" FOREIGN KEY ("used_voucher_id") REFERENCES "voucher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
