-- Stock can never go negative or be promised twice: the database refuses any write that would do it,
-- even if application code were wrong (ADR-0005).
ALTER TABLE "bake_batch"
  ADD CONSTRAINT "bake_batch_quantity_check" CHECK ("quantity" >= 0),
  ADD CONSTRAINT "bake_batch_reserved_qty_check" CHECK ("reserved_qty" >= 0),
  ADD CONSTRAINT "bake_batch_sold_qty_check" CHECK ("sold_qty" >= 0),
  ADD CONSTRAINT "bake_batch_stock_check" CHECK ("reserved_qty" + "sold_qty" <= "quantity");
