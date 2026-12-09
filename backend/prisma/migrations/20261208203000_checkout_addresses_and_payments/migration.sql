ALTER TYPE "PaymentMethod" ADD VALUE 'ONLINE';
ALTER TYPE "PaymentMethod" ADD VALUE 'ADVANCE_ONLINE';
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'PARTIALLY_PAID', 'FAILED', 'REFUNDED');

ALTER TABLE "User"
  ADD COLUMN "wholesaleAdvancePercent" DECIMAL(5, 2) NOT NULL DEFAULT 0;

ALTER TABLE "Product"
  ALTER COLUMN "price" TYPE DECIMAL(12, 2) USING ROUND("price"::numeric, 2),
  ALTER COLUMN "originalPrice" TYPE DECIMAL(12, 2) USING ROUND("originalPrice"::numeric, 2),
  ALTER COLUMN "wholesalePrice" TYPE DECIMAL(12, 2) USING ROUND("wholesalePrice"::numeric, 2);

ALTER TABLE "Order"
  ALTER COLUMN "totalAmount" TYPE DECIMAL(12, 2) USING ROUND("totalAmount"::numeric, 2),
  ADD COLUMN "isWholesale" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "OrderItem"
  ALTER COLUMN "unitPrice" TYPE DECIMAL(12, 2) USING ROUND("unitPrice"::numeric, 2),
  ADD COLUMN "isWholesale" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Delivery"
  ALTER COLUMN "pickupLatitude" TYPE DECIMAL(9, 6) USING ROUND("pickupLatitude"::numeric, 6),
  ALTER COLUMN "pickupLongitude" TYPE DECIMAL(9, 6) USING ROUND("pickupLongitude"::numeric, 6),
  ALTER COLUMN "sellerBudget" TYPE DECIMAL(12, 2) USING ROUND("sellerBudget"::numeric, 2),
  ALTER COLUMN "finalFee" TYPE DECIMAL(12, 2) USING ROUND("finalFee"::numeric, 2);

ALTER TABLE "DeliveryOffer"
  ALTER COLUMN "amount" TYPE DECIMAL(12, 2) USING ROUND("amount"::numeric, 2);

CREATE TABLE "DeliveryAddress" (
  "id" TEXT NOT NULL,
  "formattedAddress" TEXT NOT NULL,
  "latitude" DECIMAL(9, 6) NOT NULL,
  "longitude" DECIMAL(9, 6) NOT NULL,
  "city" TEXT,
  "area" TEXT,
  "instructions" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "userId" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  CONSTRAINT "DeliveryAddress_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Payment" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "buyerId" TEXT NOT NULL,
  "paymentMethod" "PaymentMethod" NOT NULL,
  "totalAmount" DECIMAL(12, 2) NOT NULL,
  "advancePercentage" DECIMAL(5, 2) NOT NULL DEFAULT 0,
  "advanceAmount" DECIMAL(12, 2) NOT NULL,
  "amountPaid" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "remainingAmount" DECIMAL(12, 2) NOT NULL,
  "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "refundedAmount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PaymentTransaction" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "providerReference" TEXT,
  "idempotencyKey" TEXT NOT NULL,
  "amount" DECIMAL(12, 2) NOT NULL,
  "refundedAmount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'PKR',
  "method" TEXT NOT NULL,
  "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "checkoutUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "paidAt" TIMESTAMP(3),
  CONSTRAINT "PaymentTransaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PaymentAllocation" (
  "id" TEXT NOT NULL,
  "transactionId" TEXT NOT NULL,
  "paymentId" TEXT NOT NULL,
  "amount" DECIMAL(12, 2) NOT NULL,
  "refundedAmount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  CONSTRAINT "PaymentAllocation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DeliveryAddress_orderId_key" ON "DeliveryAddress"("orderId");
CREATE INDEX "DeliveryAddress_userId_createdAt_idx" ON "DeliveryAddress"("userId", "createdAt");
CREATE UNIQUE INDEX "Payment_orderId_key" ON "Payment"("orderId");
CREATE INDEX "Payment_buyerId_status_idx" ON "Payment"("buyerId", "status");
CREATE UNIQUE INDEX "PaymentTransaction_providerReference_key" ON "PaymentTransaction"("providerReference");
CREATE UNIQUE INDEX "PaymentTransaction_idempotencyKey_key" ON "PaymentTransaction"("idempotencyKey");
CREATE INDEX "PaymentTransaction_status_createdAt_idx" ON "PaymentTransaction"("status", "createdAt");
CREATE UNIQUE INDEX "PaymentAllocation_transactionId_paymentId_key" ON "PaymentAllocation"("transactionId", "paymentId");
CREATE INDEX "PaymentAllocation_paymentId_idx" ON "PaymentAllocation"("paymentId");

ALTER TABLE "DeliveryAddress"
  ADD CONSTRAINT "DeliveryAddress_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "DeliveryAddress_orderId_fkey"
  FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_orderId_fkey"
  FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "Payment_buyerId_fkey"
  FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentAllocation"
  ADD CONSTRAINT "PaymentAllocation_transactionId_fkey"
  FOREIGN KEY ("transactionId") REFERENCES "PaymentTransaction"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "PaymentAllocation_paymentId_fkey"
  FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
