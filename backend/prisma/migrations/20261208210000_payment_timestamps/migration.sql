ALTER TABLE "Payment"
  ADD COLUMN "paidAt" TIMESTAMP(3),
  ADD COLUMN "refundedAt" TIMESTAMP(3);

ALTER TABLE "PaymentTransaction"
  ADD COLUMN "refundedAt" TIMESTAMP(3);
