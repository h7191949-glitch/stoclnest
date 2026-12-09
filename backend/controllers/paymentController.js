import { createHmac, timingSafeEqual } from "node:crypto";
import prisma from "../src/config/prisma.js";
import { Prisma } from "../src/generated/prisma/client.ts";
import { getPaymentGateway } from "../services/paymentGateway.js";

const paymentTransactionView = {
  id: true,
  provider: true,
  providerReference: true,
  amount: true,
  currency: true,
  method: true,
  status: true,
  refundedAmount: true,
  createdAt: true,
  paidAt: true,
  refundedAt: true,
};

const paymentInclude = {
  allocations: {
    include: { transaction: { select: paymentTransactionView } },
    orderBy: { transaction: { createdAt: "desc" } },
  },
};

const toDecimal = (value) => new Prisma.Decimal(value);
const toMinorUnits = (value) => Number(toDecimal(value).mul(100).toFixed(0));

function paymentError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function setPaymentBalance(payment, amountPaid, refundedAmount = payment.refundedAmount) {
  const remainingAmount = Prisma.Decimal.max(payment.totalAmount.minus(amountPaid), 0);
  let status;
  if (remainingAmount.isZero()) status = "PAID";
  else if (amountPaid.gt(0)) status = "PARTIALLY_PAID";
  else if (refundedAmount.gt(0)) status = "REFUNDED";
  else status = "PENDING";
  return { amountPaid, remainingAmount, status };
}

export const getPaymentConfig = (_req, res) => {
  const gateway = getPaymentGateway();
  return res.json({
    success: true,
    onlineEnabled: gateway.configured,
    webhookConfigured: gateway.webhookConfigured,
    provider: gateway.provider,
  });
};

export const createCheckout = async (req, res) => {
  const { orderIds, idempotencyKey, payRemaining = false } = req.body || {};
  const uniqueOrderIds = Array.isArray(orderIds) ? [...new Set(orderIds)] : [];
  if (uniqueOrderIds.length === 0 || uniqueOrderIds.length > 50
    || uniqueOrderIds.some((id) => typeof id !== "string" || !id)
    || typeof idempotencyKey !== "string"
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)) {
    return res.status(400).json({ success: false, message: "Provide valid order IDs and an idempotency key" });
  }
  if (typeof payRemaining !== "boolean") {
    return res.status(400).json({ success: false, message: "payRemaining must be a boolean" });
  }

  const gateway = getPaymentGateway();
  if (!gateway.configured) {
    return res.status(503).json({ success: false, message: "Safepay sandbox credentials are not configured" });
  }

  const existing = await prisma.paymentTransaction.findUnique({
    where: { idempotencyKey },
    include: { allocations: { include: { payment: true } } },
  });
  if (existing) {
    const sameOrders = existing.allocations.length === uniqueOrderIds.length
      && existing.allocations.every((allocation) =>
        uniqueOrderIds.includes(allocation.payment.orderId)
        && allocation.payment.buyerId === req.user.id
      );
    const sameAmounts = sameOrders && existing.allocations.every((allocation) => {
      const { payment } = allocation;
      const due = payRemaining
        ? payment.remainingAmount
        : payment.paymentMethod === "ADVANCE_ONLINE"
          ? Prisma.Decimal.max(payment.advanceAmount.minus(payment.amountPaid), 0)
          : payment.remainingAmount;
      return allocation.amount.eq(due);
    });
    if (!sameOrders || !sameAmounts || !existing.checkoutUrl || ["FAILED", "REFUNDED"].includes(existing.status)) {
      return res.status(409).json({ success: false, message: "This checkout request cannot be reused" });
    }
    return res.json({
      success: true,
      transactionId: existing.id,
      checkoutUrl: existing.checkoutUrl,
      status: existing.status,
    });
  }

  const payments = await prisma.payment.findMany({
    where: { buyerId: req.user.id, orderId: { in: uniqueOrderIds } },
    include: { order: { select: { id: true, status: true } } },
  });
  if (payments.length !== uniqueOrderIds.length) {
    return res.status(404).json({ success: false, message: "One or more orders were not found" });
  }
  if (payments.some((payment) => payment.paymentMethod === "COD" || payment.order.status === "CANCELLED")) {
    return res.status(409).json({ success: false, message: "These orders do not have an online payment due" });
  }
  if (payRemaining && payments.some((payment) => payment.paymentMethod !== "ADVANCE_ONLINE"
    || payment.amountPaid.lt(payment.advanceAmount))) {
    return res.status(409).json({ success: false, message: "The wholesale advance must be paid before settling its remaining balance" });
  }

  const allocations = payments.map((payment) => {
    const amount = payRemaining
      ? payment.remainingAmount
      : payment.paymentMethod === "ADVANCE_ONLINE"
      ? payment.advanceAmount.minus(payment.amountPaid)
      : payment.remainingAmount;
    return { payment, amount: Prisma.Decimal.max(amount, 0) };
  }).filter((allocation) => allocation.amount.gt(0));
  if (allocations.length !== payments.length) {
    return res.status(409).json({ success: false, message: "There is no online balance due for one or more orders" });
  }
  const amount = allocations.reduce((sum, allocation) => sum.plus(allocation.amount), new Prisma.Decimal(0));

  const activeTransaction = await prisma.paymentTransaction.findFirst({
    where: {
      status: { in: ["PENDING", "PROCESSING", "FAILED"] },
      providerReference: { not: null },
      allocations: { some: { paymentId: { in: payments.map((payment) => payment.id) } } },
    },
    include: { allocations: { include: { payment: true } } },
  });
  if (activeTransaction) {
    const sameOrders = activeTransaction.allocations.length === payments.length
      && activeTransaction.allocations.every((allocation) =>
        payments.some((payment) => payment.id === allocation.paymentId)
        && allocation.payment.buyerId === req.user.id
      );
    if (!sameOrders) {
      return res.status(409).json({ success: false, message: "Another online checkout is already pending for these orders" });
    }
    const sameAmounts = activeTransaction.allocations.length === allocations.length
      && activeTransaction.allocations.every((allocation) => allocations.some((expected) =>
        expected.payment.id === allocation.paymentId && expected.amount.eq(allocation.amount)
      ));
    if (!sameAmounts) {
      return res.status(409).json({ success: false, message: "Another online checkout is already in progress for a different payment amount" });
    }
    if (!activeTransaction.checkoutUrl) {
      return res.status(409).json({ success: false, message: "The existing checkout is being prepared. Try again shortly." });
    }
    if (sameOrders && activeTransaction.checkoutUrl) {
      try {
        const statusResponse = await gateway.fetchTracker(activeTransaction.providerReference);
        const tracker = statusResponse?.data?.tracker;
        if (tracker?.state === "TRACKER_ENDED") {
          const quote = tracker.purchase_totals?.quote_amount;
          if (quote?.currency !== activeTransaction.currency
            || Number(quote.amount) !== toMinorUnits(activeTransaction.amount)) {
            return res.status(409).json({ success: false, message: "Provider payment amount does not match this checkout" });
          }
          await applyPaymentSuccess(activeTransaction.id);
          return res.status(409).json({ success: false, message: "This checkout has already been completed. Refresh your payment history." });
        }
        if (["TRACKER_CANCELLED", "TRACKER_EXPIRED"].includes(tracker?.state)) {
          await applyPaymentFailure(activeTransaction.id);
        } else {
          return res.json({
            success: true,
            transactionId: activeTransaction.id,
            checkoutUrl: activeTransaction.checkoutUrl,
            status: activeTransaction.status,
          });
        }
      } catch (error) {
        console.error("Safepay checkout status lookup failed", { name: error.name, status: error.status });
        return res.status(502).json({ success: false, message: "Could not verify the existing checkout. Try again shortly." });
      }
    }
  }

  let transaction;
  try {
    transaction = await prisma.$transaction(async (tx) => {
      const created = await tx.paymentTransaction.create({
        data: {
          provider: gateway.provider.toUpperCase(),
          idempotencyKey,
          amount,
          currency: "PKR",
          method: "HOSTED_CHECKOUT",
          status: "PENDING",
          allocations: {
            create: allocations.map(({ payment, amount: allocationAmount }) => ({
              paymentId: payment.id,
              amount: allocationAmount,
            })),
          },
        },
        include: { allocations: true },
      });
      for (const { payment } of allocations) {
        const updatedPayment = await tx.payment.updateMany({
          where: {
            id: payment.id,
            status: {
              in: payRemaining
                ? ["PENDING", "PARTIALLY_PAID", "FAILED"]
                : ["PENDING", "FAILED"],
            },
            order: { is: { status: { not: "CANCELLED" } } },
          },
          data: { status: "PROCESSING" },
        });
        if (updatedPayment.count !== 1) {
          throw paymentError("Order is no longer available for online payment", 409);
        }
      }
      return created;
    }, { isolationLevel: "Serializable" });
  } catch (error) {
    if (error.code === "P2034" || error.code === "P2002") {
      return res.status(409).json({ success: false, message: "A checkout was started at the same time. Reload your payment page and retry." });
    }
    throw error;
  }

  try {
    const checkout = await gateway.createCheckout({
      transaction,
      orderIds: uniqueOrderIds,
      amount,
    });
    const updated = await prisma.paymentTransaction.update({
      where: { id: transaction.id },
      data: {
        providerReference: checkout.providerReference,
        checkoutUrl: checkout.checkoutUrl,
        status: "PROCESSING",
      },
    });
    return res.status(201).json({
      success: true,
      transactionId: updated.id,
      checkoutUrl: updated.checkoutUrl,
      status: updated.status,
    });
  } catch (error) {
    await prisma.$transaction(async (tx) => {
      await tx.paymentTransaction.updateMany({
        where: { id: transaction.id, status: { in: ["PENDING", "PROCESSING"] } },
        data: { status: "FAILED" },
      });
      for (const { payment } of allocations) {
        await tx.payment.updateMany({
          where: { id: payment.id, amountPaid: 0 },
          data: { status: "FAILED" },
        });
      }
    });
    console.error("Safepay checkout initialization failed", {
      name: error.name,
      status: error.status,
    });
    return res.status(502).json({
      success: false,
      message: "Safepay could not start checkout. Your order remains available in My Payments so you can retry.",
    });
  }
};

async function applyPaymentSuccess(transactionId) {
  return prisma.$transaction(async (tx) => {
    const transaction = await tx.paymentTransaction.findUnique({
      where: { id: transactionId },
      include: { allocations: { include: { payment: true } } },
    });
    if (!transaction || ["PAID", "REFUNDED"].includes(transaction.status)) return false;
    const changed = await tx.paymentTransaction.updateMany({
      where: { id: transaction.id, status: { in: ["PENDING", "PROCESSING", "FAILED"] } },
      data: { status: "PAID", paidAt: new Date() },
    });
    if (changed.count !== 1) return false;
    const paidAt = new Date();

    for (const allocation of transaction.allocations) {
      const payment = allocation.payment;
      const amountPaid = payment.amountPaid.plus(allocation.amount);
      const balance = setPaymentBalance(payment, amountPaid);
      await tx.payment.update({
        where: { id: payment.id },
        data: { ...balance, paidAt: payment.paidAt || paidAt },
      });
    }
    return true;
  });
}

async function applyPaymentFailure(transactionId) {
  return prisma.$transaction(async (tx) => {
    const transaction = await tx.paymentTransaction.findUnique({
      where: { id: transactionId },
      include: { allocations: { include: { payment: true } } },
    });
    if (!transaction || ["PAID", "REFUNDED"].includes(transaction.status)) return false;
    const changed = await tx.paymentTransaction.updateMany({
      where: { id: transaction.id, status: { in: ["PENDING", "PROCESSING"] } },
      data: { status: "FAILED" },
    });
    if (changed.count !== 1) return false;
    for (const allocation of transaction.allocations) {
      if (allocation.payment.amountPaid.isZero()) {
        await tx.payment.update({
          where: { id: allocation.paymentId },
          data: { status: "FAILED" },
        });
      }
    }
    return true;
  });
}

async function applyPaymentRefund(transactionId, refundAmount) {
  return prisma.$transaction(async (tx) => {
    const transaction = await tx.paymentTransaction.findUnique({
      where: { id: transactionId },
      include: { allocations: { include: { payment: true } } },
    });
    if (!transaction || !["PAID", "REFUNDED"].includes(transaction.status)) {
      throw paymentError("Refund does not match a completed transaction", 409);
    }
    const remainingRefundable = transaction.amount.minus(transaction.refundedAmount);
    if (refundAmount.lte(0) || refundAmount.gt(remainingRefundable)) {
      throw paymentError("Refund amount exceeds the remaining transaction amount", 409);
    }
    const totalRefunded = transaction.refundedAmount.plus(refundAmount);
    const refundedAt = new Date();
    const changed = await tx.paymentTransaction.updateMany({
      where: {
        id: transaction.id,
        refundedAmount: transaction.refundedAmount,
        status: { in: ["PAID", "REFUNDED"] },
      },
      data: {
        refundedAmount: totalRefunded,
        status: totalRefunded.gte(transaction.amount) ? "REFUNDED" : "PAID",
        refundedAt,
      },
    });
    if (changed.count !== 1) throw paymentError("Transaction changed while processing the refund", 409);

    let remainingToAllocate = refundAmount;
    for (const allocation of transaction.allocations) {
      if (remainingToAllocate.isZero()) break;
      const refundable = allocation.amount.minus(allocation.refundedAmount);
      const amount = Prisma.Decimal.min(refundable, remainingToAllocate);
      if (amount.lte(0)) continue;
      const updatedRefund = allocation.refundedAmount.plus(amount);
      const updatedAllocation = await tx.paymentAllocation.updateMany({
        where: { id: allocation.id, refundedAmount: allocation.refundedAmount },
        data: { refundedAmount: updatedRefund },
      });
      if (updatedAllocation.count !== 1) throw paymentError("Payment allocation changed during refund", 409);

      const payment = allocation.payment;
      const amountPaid = Prisma.Decimal.max(payment.amountPaid.minus(amount), 0);
      const refundedAmount = payment.refundedAmount.plus(amount);
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          ...setPaymentBalance(payment, amountPaid, refundedAmount),
          refundedAmount,
          refundedAt,
        },
      });
      remainingToAllocate = remainingToAllocate.minus(amount);
    }
    if (!remainingToAllocate.isZero()) throw paymentError("Refund could not be allocated to the order payments", 409);
    return true;
  });
}

function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.SAFEPAY_WEBHOOK_SECRET;
  if (!secret || !Buffer.isBuffer(rawBody) || typeof signature !== "string") return false;
  const supplied = Buffer.from(signature, "hex");
  if (supplied.length !== 64) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest();
  return timingSafeEqual(expected, supplied);
}

export const safepayWebhook = async (req, res) => {
  const signature = req.get("x-sfpy-signature");
  if (!verifyWebhookSignature(req.rawBody, signature)) {
    return res.status(400).json({ success: false, message: "Invalid Safepay webhook signature" });
  }
  let event;
  try {
    event = JSON.parse(req.rawBody.toString("utf8"));
  } catch {
    return res.status(400).json({ success: false, message: "Invalid webhook payload" });
  }
  const tracker = event?.data?.tracker;
  if (typeof tracker !== "string" || !tracker) {
    return res.status(400).json({ success: false, message: "Webhook is missing its payment reference" });
  }
  const transaction = await prisma.paymentTransaction.findUnique({
    where: { providerReference: tracker },
  });
  if (!transaction || transaction.provider !== "SAFEPAY") {
    return res.status(404).json({ success: false, message: "Payment transaction not found" });
  }
  const transactionId = event.data.metadata?.payment_transaction_id;
  if (transactionId && transactionId !== transaction.id) {
    return res.status(400).json({ success: false, message: "Webhook transaction reference does not match" });
  }

  try {
    if (event.type === "payment.succeeded") {
      if (event.data.currency !== transaction.currency
        || Number(event.data.amount) !== toMinorUnits(transaction.amount)) {
        return res.status(400).json({ success: false, message: "Webhook amount does not match the payment" });
      }
      await applyPaymentSuccess(transaction.id);
    } else if (event.type === "payment.failed") {
      await applyPaymentFailure(transaction.id);
    } else if (event.type === "payment.refunded") {
      if (event.data.currency !== transaction.currency || !Number.isInteger(Number(event.data.refund_amount))) {
        return res.status(400).json({ success: false, message: "Invalid refund amount or currency" });
      }
      await applyPaymentRefund(transaction.id, new Prisma.Decimal(event.data.refund_amount).div(100));
    }
    return res.status(200).json({ success: true, received: true });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    throw error;
  }
};

export const listBuyerPayments = async (req, res) => {
  const payments = await prisma.payment.findMany({
    where: { buyerId: req.user.id },
    include: {
      order: { select: { id: true, status: true, totalAmount: true, isWholesale: true, createdAt: true } },
      ...paymentInclude,
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json({ success: true, payments });
};

export const listSellerPayments = async (req, res) => {
  const payments = await prisma.payment.findMany({
    where: {
      order: { is: { items: { some: { product: { is: { sellerId: req.user.id } } } } } },
    },
    include: {
      order: {
        select: {
          id: true,
          status: true,
          totalAmount: true,
          isWholesale: true,
          createdAt: true,
        },
      },
      ...paymentInclude,
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json({ success: true, payments });
};

export const listAdminPayments = async (_req, res) => {
  const payments = await prisma.payment.findMany({
    include: {
      buyer: { select: { id: true, name: true, email: true } },
      order: { select: { id: true, status: true, totalAmount: true, isWholesale: true, createdAt: true } },
      ...paymentInclude,
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json({ success: true, payments });
};

export const getPaymentTransaction = async (req, res) => {
  const transaction = await prisma.paymentTransaction.findUnique({
    where: { id: req.params.id },
    include: {
      allocations: {
        include: { payment: { select: { buyerId: true, orderId: true } } },
      },
    },
  });
  if (!transaction || transaction.allocations.length === 0
    || transaction.allocations.some((allocation) => allocation.payment.buyerId !== req.user.id)) {
    return res.status(404).json({ success: false, message: "Payment transaction not found" });
  }

  if (["PENDING", "PROCESSING", "FAILED"].includes(transaction.status) && transaction.providerReference) {
    try {
      const gateway = getPaymentGateway();
      const response = await gateway.fetchTracker(transaction.providerReference);
      const tracker = response?.data?.tracker;
      if (tracker?.state === "TRACKER_ENDED") {
        const quote = tracker.purchase_totals?.quote_amount;
        if (quote?.currency === transaction.currency
          && Number(quote.amount) === toMinorUnits(transaction.amount)) {
          await applyPaymentSuccess(transaction.id);
        }
      } else if (["TRACKER_CANCELLED", "TRACKER_EXPIRED"].includes(tracker?.state)) {
        await applyPaymentFailure(transaction.id);
      }
    } catch (error) {
      console.error("Safepay status refresh failed", { name: error.name, status: error.status });
    }
  }

  const updated = await prisma.paymentTransaction.findUnique({
    where: { id: transaction.id },
    select: paymentTransactionView,
  });
  return res.json({ success: true, transaction: updated });
};
