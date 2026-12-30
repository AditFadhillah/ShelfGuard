CREATE TABLE IF NOT EXISTS "OfficeDispatch" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "inventoryItemId" TEXT,
  "itemName" VARCHAR(255) NOT NULL,
  "sku" VARCHAR(50) NOT NULL,
  "office" VARCHAR(255) NOT NULL,
  "quantity" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OfficeDispatch_inventoryItemId_fkey"
    FOREIGN KEY ("inventoryItemId") REFERENCES "InventoryItem"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);
