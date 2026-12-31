ALTER TABLE "OfficeDispatch"
  ADD COLUMN IF NOT EXISTS "status" VARCHAR(20),
  ADD COLUMN IF NOT EXISTS "statusChangedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "OfficeDispatch_status_statusChangedAt_idx"
  ON "OfficeDispatch"("status", "statusChangedAt");

CREATE TABLE IF NOT EXISTS "DispatchEvent" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "dispatchId" TEXT NOT NULL,
  "status" VARCHAR(20) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DispatchEvent_dispatchId_fkey"
    FOREIGN KEY ("dispatchId") REFERENCES "OfficeDispatch"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "DispatchEvent_dispatchId_status_key"
  ON "DispatchEvent"("dispatchId", "status");
