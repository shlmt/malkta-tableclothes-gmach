ALTER TABLE "Order" ADD COLUMN "pickupDate" DATE;
UPDATE "Order" SET "pickupDate" = "eventDate" - 1;
ALTER TABLE "Order" ALTER COLUMN "pickupDate" SET NOT NULL;