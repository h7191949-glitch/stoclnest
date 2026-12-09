ALTER TYPE "UserRole" ADD VALUE 'DELIVERY_PARTNER';

CREATE TYPE "PaymentMethod" AS ENUM ('COD');
CREATE TYPE "ComplaintStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'RESOLVED', 'REJECTED');

ALTER TABLE "User"
  ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "sellerVerified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "sellerActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "address" TEXT,
  ADD COLUMN "pickupAddress" TEXT;

ALTER TABLE "Product"
  ADD COLUMN "originalPrice" DOUBLE PRECISION;

ALTER TABLE "Order"
  ADD COLUMN "pickup" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'COD';

ALTER TABLE "Delivery"
  ADD COLUMN "assignedPartnerId" TEXT;

CREATE TABLE "Complaint" (
  "id" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "status" "ComplaintStatus" NOT NULL DEFAULT 'OPEN',
  "response" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "orderId" TEXT NOT NULL,
  "reporterId" TEXT NOT NULL,
  CONSTRAINT "Complaint_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Delivery_assignedPartnerId_idx" ON "Delivery"("assignedPartnerId");
CREATE INDEX "Complaint_orderId_idx" ON "Complaint"("orderId");
CREATE INDEX "Complaint_reporterId_idx" ON "Complaint"("reporterId");

ALTER TABLE "Delivery"
  ADD CONSTRAINT "Delivery_assignedPartnerId_fkey"
  FOREIGN KEY ("assignedPartnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Complaint"
  ADD CONSTRAINT "Complaint_orderId_fkey"
  FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "Complaint_reporterId_fkey"
  FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
