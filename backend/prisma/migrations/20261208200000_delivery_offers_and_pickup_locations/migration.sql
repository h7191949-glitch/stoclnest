CREATE TYPE "DeliveryOfferStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

ALTER TABLE "Delivery"
  ADD COLUMN "pickupAddress" TEXT,
  ADD COLUMN "pickupLatitude" DOUBLE PRECISION,
  ADD COLUMN "pickupLongitude" DOUBLE PRECISION,
  ADD COLUMN "sellerBudget" DOUBLE PRECISION,
  ADD COLUMN "finalFee" DOUBLE PRECISION,
  ADD COLUMN "buyerAcceptedFee" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "DeliveryOffer" (
  "id" TEXT NOT NULL,
  "amount" DOUBLE PRECISION NOT NULL,
  "status" "DeliveryOfferStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deliveryId" TEXT NOT NULL,
  "partnerId" TEXT NOT NULL,
  CONSTRAINT "DeliveryOffer_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DeliveryOffer_deliveryId_partnerId_key"
  ON "DeliveryOffer"("deliveryId", "partnerId");
CREATE INDEX "DeliveryOffer_partnerId_status_idx"
  ON "DeliveryOffer"("partnerId", "status");

ALTER TABLE "DeliveryOffer"
  ADD CONSTRAINT "DeliveryOffer_deliveryId_fkey"
  FOREIGN KEY ("deliveryId") REFERENCES "Delivery"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "DeliveryOffer_partnerId_fkey"
  FOREIGN KEY ("partnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
