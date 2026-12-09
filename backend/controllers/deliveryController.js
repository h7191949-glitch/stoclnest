import prisma from "../src/config/prisma.js";
import { hasAtMostTwoDecimalPlaces } from "../utils/money.js";

export const listAvailableDeliveries = async (req, res) => {
  const deliveries = await prisma.delivery.findMany({
    where: {
      assignedPartnerId: null,
      status: "PENDING",
      sellerBudget: { not: null },
      finalFee: null,
      order: { is: { pickup: false, status: "PROCESSING" } },
    },
    include: {
      order: {
        select: {
          id: true,
          status: true,
          createdAt: true,
          items: {
            include: {
              product: { select: { name: true } },
            },
          },
        },
      },
      offers: {
        where: { partnerId: req.user.id, status: "PENDING" },
        select: { id: true, amount: true, status: true },
      },
    },
    orderBy: { order: { createdAt: "asc" } },
  });
  return res.json({ success: true, deliveries });
};

export const submitDeliveryOffer = async (req, res) => {
  const { amount } = req.body || {};
  if (typeof amount !== "number" || amount <= 0 || !hasAtMostTwoDecimalPlaces(amount)) {
    return res.status(400).json({ success: false, message: "Enter a valid bid amount with up to two decimal places" });
  }

  try {
    const offer = await prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.findFirst({
        where: {
          id: req.params.id,
          assignedPartnerId: null,
          status: "PENDING",
          sellerBudget: { not: null },
          finalFee: null,
          order: { is: { pickup: false, status: "PROCESSING" } },
        },
        select: { id: true, sellerBudget: true },
      });
      if (!delivery) {
        const error = new Error("This delivery is no longer accepting bids");
        error.status = 409;
        throw error;
      }
      if (amount > delivery.sellerBudget) {
        const error = new Error("Your bid cannot be higher than the seller's budget");
        error.status = 400;
        throw error;
      }
      return tx.deliveryOffer.upsert({
        where: { deliveryId_partnerId: { deliveryId: delivery.id, partnerId: req.user.id } },
        create: { deliveryId: delivery.id, partnerId: req.user.id, amount },
        update: { amount, status: "PENDING" },
      });
    }, { isolationLevel: "Serializable" });
    return res.status(201).json({ success: true, offer });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    if (error.code === "P2034") {
      return res.status(409).json({ success: false, message: "Delivery changed while placing your bid. Reload and try again." });
    }
    throw error;
  }
};

export const listMyDeliveries = async (req, res) => {
  const deliveries = await prisma.delivery.findMany({
    where: { assignedPartnerId: req.user.id },
    include: {
      order: {
        include: {
          buyer: { select: { id: true, name: true, phone: true } },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  seller: { select: { id: true, name: true } },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { order: { createdAt: "desc" } },
  });
  return res.json({ success: true, deliveries });
};

export const updateDeliveryStatus = async (req, res) => {
  const { status } = req.body || {};
  const allowedNext = {
    PENDING: "PICKED_UP",
    PICKED_UP: "IN_TRANSIT",
    IN_TRANSIT: "DELIVERED",
  };
  if (!Object.prototype.hasOwnProperty.call(allowedNext, status)) {
    return res.status(400).json({ success: false, message: "Invalid delivery status" });
  }
  const delivery = await prisma.delivery.findUnique({
    where: { id: req.params.id },
    include: { order: true },
  });
  if (!delivery) return res.status(404).json({ success: false, message: "Delivery not found" });
  if (delivery.assignedPartnerId !== req.user.id) {
    return res.status(403).json({ success: false, message: "This delivery is not assigned to you" });
  }
  if (allowedNext[delivery.status] !== status) {
    return res.status(409).json({ success: false, message: "Invalid delivery status transition" });
  }
  if (delivery.status === "PENDING" && (!delivery.buyerAcceptedFee || delivery.finalFee === null)) {
    return res.status(409).json({ success: false, message: "The buyer must approve the delivery fee before pickup" });
  }
  const orderStatus = { PICKED_UP: "PROCESSING", IN_TRANSIT: "SHIPPED", DELIVERED: "DELIVERED" }[status];
  if (delivery.order.status === "CANCELLED" || delivery.order.status === "DELIVERED") {
    return res.status(409).json({ success: false, message: "Order is no longer deliverable" });
  }
  if (status === "PICKED_UP" && !["CONFIRMED", "PROCESSING"].includes(delivery.order.status)) {
    return res.status(409).json({ success: false, message: "Order must be confirmed before pickup" });
  }
  if (status === "IN_TRANSIT" && !["PROCESSING", "SHIPPED"].includes(delivery.order.status)) {
    return res.status(409).json({ success: false, message: "Order is not ready for transit" });
  }
  const updated = await prisma.$transaction(async (tx) => {
    const changed = await tx.delivery.updateMany({
      where: { id: delivery.id, status: delivery.status, assignedPartnerId: req.user.id },
      data: { status },
    });
    if (changed.count !== 1) {
      const error = new Error("Delivery status changed; reload and retry");
      error.status = 409;
      throw error;
    }
    const updatedOrder = await tx.order.updateMany({
      where: { id: delivery.orderId, status: delivery.order.status },
      data: { status: orderStatus },
    });
    if (updatedOrder.count !== 1) {
      const error = new Error("Order status changed; reload and retry");
      error.status = 409;
      throw error;
    }
    return tx.delivery.findUnique({
      where: { id: delivery.id },
      include: { order: true, assignedPartner: { select: { id: true, name: true } } },
    });
  });
  return res.json({ success: true, delivery: updated });
};
