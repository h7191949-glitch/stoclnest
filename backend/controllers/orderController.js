import prisma from "../src/config/prisma.js";
import { Prisma } from "../src/generated/prisma/client.ts";
import { hasAtMostTwoDecimalPlaces } from "../utils/money.js";

const orderInclude = {
  buyer: { select: { id: true, name: true, email: true, phone: true } },
  items: {
    include: {
      product: { select: { id: true, name: true, sellerId: true, image: true } },
    },
  },
  delivery: {
    include: { assignedPartner: { select: { id: true, name: true } } },
  },
  deliveryLocation: true,
  payment: true,
};

const sellerOrderInclude = {
  ...orderInclude,
  delivery: {
    include: {
      offers: {
        where: { status: "PENDING" },
        include: { partner: { select: { id: true, name: true, phone: true } } },
      },
      assignedPartner: { select: { id: true, name: true } },
    },
  },
};

const transitions = {
  PENDING: ["CONFIRMED"],
  CONFIRMED: ["PROCESSING"],
};

function requestError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function getOrderGroups(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50
    || items.some((item) => !item || typeof item.productId !== "string"
      || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1)) {
    throw requestError("Provide valid order items");
  }
  const quantities = new Map();
  for (const item of items) quantities.set(item.productId, (quantities.get(item.productId) || 0) + Number(item.quantity));
  const products = await prisma.product.findMany({
    where: { id: { in: [...quantities.keys()] } },
    include: {
      seller: {
        select: {
          id: true,
          isActive: true,
          sellerVerified: true,
          sellerActive: true,
          pickupAddress: true,
          wholesaleAdvancePercent: true,
        },
      },
    },
  });
  if (products.length !== quantities.size) throw requestError("One or more products do not exist");
  const byId = new Map(products.map((product) => [product.id, product]));
  const grouped = new Map();
  for (const [productId, quantity] of quantities.entries()) {
    const product = byId.get(productId);
    if (product.status !== "ACTIVE" || product.expiryDate <= new Date()
      || !product.seller.isActive || !product.seller.sellerVerified || !product.seller.sellerActive) {
      throw requestError(`Product ${product.name} is not available for purchase`);
    }
    if (quantity < product.minOrderQty || quantity > product.quantity) {
      throw requestError(`Invalid quantity for ${product.name}`);
    }
    if (!grouped.has(product.sellerId)) grouped.set(product.sellerId, []);
    const wholesale = product.wholesalePrice !== null && quantity >= product.minOrderQty;
    grouped.get(product.sellerId).push({
      product,
      quantity,
      wholesale,
      unitPrice: wholesale ? product.wholesalePrice : product.price,
    });
  }
  return [...grouped.values()].map((lines) => {
    const seller = lines[0].product.seller;
    const totalAmount = lines.reduce(
      (total, line) => total.plus(line.unitPrice.mul(line.quantity)),
      new Prisma.Decimal(0)
    );
    const isWholesale = lines.some((line) => line.wholesale);
    const advancePercentage = isWholesale
      ? new Prisma.Decimal(seller.wholesaleAdvancePercent || 0)
      : new Prisma.Decimal(0);
    const advanceAmount = totalAmount.mul(advancePercentage).div(100).toDecimalPlaces(2);
    return { seller, lines, totalAmount, isWholesale, advancePercentage, advanceAmount };
  });
}

function paymentPlan(groups, paymentPreference) {
  if (!["COD", "ONLINE", "ADVANCE_ONLINE"].includes(paymentPreference)) {
    throw requestError("Choose a valid payment method");
  }
  return groups.map((group) => {
    const requiresAdvance = group.isWholesale && group.advancePercentage.gt(0);
    if (requiresAdvance && paymentPreference === "COD") {
      throw requestError("This wholesale order requires an online advance payment");
    }
    const paymentMethod = paymentPreference === "ONLINE"
      ? "ONLINE"
      : paymentPreference === "ADVANCE_ONLINE" && requiresAdvance
        ? "ADVANCE_ONLINE"
        : "COD";
    const amountDueNow = paymentMethod === "ONLINE"
      ? group.totalAmount
      : paymentMethod === "ADVANCE_ONLINE"
        ? group.advanceAmount
        : new Prisma.Decimal(0);
    return { ...group, paymentMethod, amountDueNow };
  });
}

export const quoteOrder = async (req, res) => {
  try {
    const groups = await getOrderGroups(req.body?.items);
    const plans = paymentPlan(groups, req.body?.paymentMethod);
    return res.json({
      success: true,
      quotes: plans.map((plan) => ({
        sellerId: plan.seller.id,
        totalAmount: plan.totalAmount.toFixed(2),
        isWholesale: plan.isWholesale,
        advancePercentage: plan.advancePercentage.toFixed(2),
        advanceAmount: plan.advanceAmount.toFixed(2),
        amountDueNow: plan.amountDueNow.toFixed(2),
        remainingAmount: plan.totalAmount.minus(plan.amountDueNow).toFixed(2),
        paymentMethod: plan.paymentMethod,
      })),
      totalAmount: plans.reduce((sum, plan) => sum.plus(plan.totalAmount), new Prisma.Decimal(0)).toFixed(2),
      amountDueNow: plans.reduce((sum, plan) => sum.plus(plan.amountDueNow), new Prisma.Decimal(0)).toFixed(2),
    });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    throw error;
  }
};

function validDeliveryLocation(location) {
  return location
    && typeof location.formattedAddress === "string"
    && location.formattedAddress.trim().length >= 5
    && location.formattedAddress.trim().length <= 500
    && typeof location.latitude === "number"
    && Number.isFinite(location.latitude)
    && location.latitude >= -90
    && location.latitude <= 90
    && typeof location.longitude === "number"
    && Number.isFinite(location.longitude)
    && location.longitude >= -180
    && location.longitude <= 180
    && ["city", "area", "instructions"].every((key) =>
      location[key] === undefined || location[key] === null
      || (typeof location[key] === "string" && location[key].length <= 300)
    );
}

export const createOrder = async (req, res) => {
  const { deliveryLocation, pickup = false, paymentMethod } = req.body || {};
  if (typeof pickup !== "boolean"
    || (!pickup && !validDeliveryLocation(deliveryLocation))) {
    return res.status(400).json({ success: false, message: "Select and confirm a delivery location (or choose seller pickup)" });
  }

  let plans;
  try {
    plans = paymentPlan(await getOrderGroups(req.body?.items), paymentMethod);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    throw error;
  }

  const now = new Date();
  try {
    const orders = await prisma.$transaction(async (tx) => {
      const created = [];
      for (const plan of plans) {
        const { seller, lines, totalAmount, isWholesale, advancePercentage, advanceAmount } = plan;
        const orderLines = [];
        for (const { product, quantity } of lines) {
          const updated = await tx.product.updateMany({
            where: {
              id: product.id,
              quantity: { gte: quantity },
              status: "ACTIVE",
              expiryDate: { gt: now },
              seller: { is: { isActive: true, sellerVerified: true, sellerActive: true } },
            },
            data: { quantity: { decrement: quantity } },
          });
          if (updated.count !== 1) {
            throw requestError(`Insufficient or expired stock for ${product.name}`, 409);
          }
          orderLines.push({
            productId: product.id,
            quantity,
            unitPrice: product.wholesalePrice !== null && quantity >= product.minOrderQty
              ? product.wholesalePrice
              : product.price,
            isWholesale: product.wholesalePrice !== null && quantity >= product.minOrderQty,
          });
        }
        const order = await tx.order.create({
          data: {
            buyerId: req.user.id,
            totalAmount,
            deliveryAddress: pickup ? seller.pickupAddress : deliveryLocation.formattedAddress.trim(),
            pickup,
            paymentMethod: plan.paymentMethod,
            isWholesale,
            items: { create: orderLines },
            payment: {
              create: {
                buyerId: req.user.id,
                paymentMethod: plan.paymentMethod,
                totalAmount,
                advancePercentage,
                advanceAmount,
                remainingAmount: totalAmount,
              },
            },
            ...(!pickup ? {
              deliveryLocation: {
                create: {
                  userId: req.user.id,
                  formattedAddress: deliveryLocation.formattedAddress.trim(),
                  latitude: new Prisma.Decimal(deliveryLocation.latitude).toDecimalPlaces(6),
                  longitude: new Prisma.Decimal(deliveryLocation.longitude).toDecimalPlaces(6),
                  city: deliveryLocation.city?.trim() || null,
                  area: deliveryLocation.area?.trim() || null,
                  instructions: deliveryLocation.instructions?.trim() || null,
                },
              },
            } : {}),
            ...(!pickup ? { delivery: { create: {} } } : {}),
          },
          include: orderInclude,
        });
        created.push(order);
      }
      return created;
    }, { maxWait: 5000, timeout: 15000 });
    return res.status(201).json({ success: true, orders, ...(orders.length === 1 ? { order: orders[0] } : {}) });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    throw error;
  }
};

export const listBuyerOrders = async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { buyerId: req.user.id },
    include: orderInclude,
    orderBy: { createdAt: "desc" },
  });
  return res.json({ success: true, orders });
};

export const listSellerOrders = async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { items: { some: { product: { is: { sellerId: req.user.id } } } } },
    include: sellerOrderInclude,
    orderBy: { createdAt: "desc" },
  });
  return res.json({ success: true, orders });
};

export const createDeliveryRequest = async (req, res) => {
  const { pickupAddress, pickupLatitude, pickupLongitude, sellerBudget } = req.body || {};
  if (typeof pickupAddress !== "string" || !pickupAddress.trim() || pickupAddress.trim().length > 300
    || typeof pickupLatitude !== "number" || !Number.isFinite(pickupLatitude) || pickupLatitude < -90 || pickupLatitude > 90
    || typeof pickupLongitude !== "number" || !Number.isFinite(pickupLongitude) || pickupLongitude < -180 || pickupLongitude > 180
    || typeof sellerBudget !== "number" || sellerBudget <= 0 || !hasAtMostTwoDecimalPlaces(sellerBudget)) {
    return res.status(400).json({ success: false, message: "Add a pickup address, map location, and valid budget (up to two decimal places)" });
  }

  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: {
      items: { include: { product: { select: { sellerId: true } } } },
      delivery: true,
    },
  });
  if (!order) return res.status(404).json({ success: false, message: "Order not found" });
  if (!order.items.length || order.items.some((item) => item.product.sellerId !== req.user.id)) {
    return res.status(403).json({ success: false, message: "You can only prepare your own orders" });
  }
  if (order.pickup || !order.delivery) {
    return res.status(409).json({ success: false, message: "This order does not require a delivery partner" });
  }
  if (order.status !== "CONFIRMED") {
    return res.status(409).json({ success: false, message: "Confirm the order before preparing it for delivery" });
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const orderChanged = await tx.order.updateMany({
        where: { id: order.id, status: "CONFIRMED", pickup: false },
        data: { status: "PROCESSING" },
      });
      if (orderChanged.count !== 1) {
        const error = new Error("Order changed; reload and try again");
        error.status = 409;
        throw error;
      }
      const deliveryChanged = await tx.delivery.updateMany({
        where: {
          id: order.delivery.id,
          status: "PENDING",
          assignedPartnerId: null,
          sellerBudget: null,
        },
        data: {
          pickupAddress: pickupAddress.trim(),
          pickupLatitude,
          pickupLongitude,
          sellerBudget,
          finalFee: null,
          buyerAcceptedFee: false,
        },
      });
      if (deliveryChanged.count !== 1) {
        const error = new Error("Delivery request already exists; reload and review it");
        error.status = 409;
        throw error;
      }
      return tx.order.findUnique({ where: { id: order.id }, include: sellerOrderInclude });
    });
    return res.json({ success: true, order: updated });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    throw error;
  }
};

export const selectDeliveryOffer = async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: {
      items: { include: { product: { select: { sellerId: true } } } },
      delivery: true,
    },
  });
  if (!order) return res.status(404).json({ success: false, message: "Order not found" });
  if (!order.items.length || order.items.some((item) => item.product.sellerId !== req.user.id)) {
    return res.status(403).json({ success: false, message: "You can only choose a delivery offer for your own orders" });
  }
  if (!order.delivery || order.status !== "PROCESSING" || order.delivery.assignedPartnerId
    || order.delivery.finalFee !== null || order.delivery.sellerBudget === null
    || order.delivery.status !== "PENDING") {
    return res.status(409).json({ success: false, message: "This delivery is not accepting an offer selection" });
  }

  const offer = await prisma.deliveryOffer.findFirst({
    where: { id: req.params.offerId, deliveryId: order.delivery.id, status: "PENDING" },
    include: { partner: { select: { id: true, name: true, role: true, isActive: true, sellerActive: true } } },
  });
  if (!offer) return res.status(404).json({ success: false, message: "Delivery offer not found" });
  if (offer.amount > order.delivery.sellerBudget) {
    return res.status(409).json({ success: false, message: "This offer is above the seller's budget" });
  }
  if (offer.partner.role !== "DELIVERY_PARTNER" || !offer.partner.isActive || !offer.partner.sellerActive) {
    return res.status(409).json({ success: false, message: "This delivery partner is no longer active" });
  }

  const delivery = await prisma.$transaction(async (tx) => {
    const claimed = await tx.delivery.updateMany({
      where: {
        id: order.delivery.id,
        status: "PENDING",
        assignedPartnerId: null,
        finalFee: null,
        sellerBudget: { gte: offer.amount },
        order: { is: { status: "PROCESSING" } },
      },
      data: {
        assignedPartnerId: offer.partnerId,
        partnerName: offer.partner.name,
        finalFee: offer.amount,
        buyerAcceptedFee: false,
      },
    });
    if (claimed.count !== 1) {
      const error = new Error("Delivery offers changed; reload and try again");
      error.status = 409;
      throw error;
    }
    const accepted = await tx.deliveryOffer.updateMany({
      where: { id: offer.id, status: "PENDING" },
      data: { status: "ACCEPTED" },
    });
    if (accepted.count !== 1) {
      const error = new Error("This offer is no longer available");
      error.status = 409;
      throw error;
    }
    await tx.deliveryOffer.updateMany({
      where: { deliveryId: order.delivery.id, status: "PENDING", id: { not: offer.id } },
      data: { status: "REJECTED" },
    });
    return tx.delivery.findUnique({
      where: { id: order.delivery.id },
      include: { assignedPartner: { select: { id: true, name: true } } },
    });
  });
  return res.json({ success: true, delivery });
};

export const acceptDeliveryFee = async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, buyerId: req.user.id },
    include: { delivery: true },
  });
  if (!order) return res.status(404).json({ success: false, message: "Order not found" });
  const delivery = order.delivery;
  if (!delivery || order.status !== "PROCESSING" || !delivery.assignedPartnerId
    || delivery.finalFee === null || delivery.status !== "PENDING") {
    return res.status(409).json({ success: false, message: "There is no delivery fee waiting for approval" });
  }
  if (delivery.buyerAcceptedFee) {
    return res.status(409).json({ success: false, message: "You already approved this delivery fee" });
  }
  const result = await prisma.delivery.updateMany({
    where: {
      id: delivery.id,
      status: "PENDING",
      assignedPartnerId: delivery.assignedPartnerId,
      finalFee: delivery.finalFee,
      buyerAcceptedFee: false,
    },
    data: { buyerAcceptedFee: true },
  });
  if (result.count !== 1) {
    return res.status(409).json({ success: false, message: "Delivery offer changed; reload and try again" });
  }
  return res.json({ success: true, message: "Delivery fee approved" });
};

export const rejectDeliveryFee = async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, buyerId: req.user.id },
    include: { delivery: true },
  });
  if (!order) return res.status(404).json({ success: false, message: "Order not found" });
  const delivery = order.delivery;
  if (!delivery || order.status !== "PROCESSING" || !delivery.assignedPartnerId
    || delivery.finalFee === null || delivery.status !== "PENDING" || delivery.buyerAcceptedFee) {
    return res.status(409).json({ success: false, message: "This delivery fee cannot be rejected" });
  }
  await prisma.$transaction(async (tx) => {
    const selected = await tx.deliveryOffer.updateMany({
      where: { deliveryId: delivery.id, status: "ACCEPTED", partnerId: delivery.assignedPartnerId },
      data: { status: "REJECTED" },
    });
    const cleared = await tx.delivery.updateMany({
      where: {
        id: delivery.id,
        status: "PENDING",
        assignedPartnerId: delivery.assignedPartnerId,
        finalFee: delivery.finalFee,
        buyerAcceptedFee: false,
      },
      data: { assignedPartnerId: null, partnerName: null, finalFee: null },
    });
    if (selected.count !== 1 || cleared.count !== 1) {
      const error = new Error("Delivery fee changed; reload and try again");
      error.status = 409;
      throw error;
    }
  });
  return res.json({ success: true, message: "Delivery fee rejected. The seller can choose another bid." });
};

export const updateOrderStatus = async (req, res) => {
  const { status } = req.body || {};
  const permitted = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
  if (!permitted.includes(status)) return res.status(400).json({ success: false, message: "Invalid order status" });
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: { include: { product: true } }, delivery: true, payment: true },
  });
  if (!order) return res.status(404).json({ success: false, message: "Order not found" });
  const isBuyer = req.user.role === "BUYER" && order.buyerId === req.user.id;
  const ownsItems = order.items.length > 0 && order.items.every((item) => item.product.sellerId === req.user.id);
  const isSeller = req.user.role === "SELLER" && ownsItems;
  if (!isBuyer && !isSeller) return res.status(403).json({ success: false, message: "You cannot update this order" });
  if (isSeller && status === "PROCESSING" && !order.pickup) {
    return res.status(409).json({ success: false, message: "Prepare this order through the delivery request workflow" });
  }

  const allowed = isBuyer
    ? order.status === "PENDING" && status === "CANCELLED"
    : transitions[order.status]?.includes(status);
  if (!allowed) return res.status(409).json({ success: false, message: "Invalid order status transition" });
  if (status === "CANCELLED" && order.payment
    && ["PROCESSING", "PAID", "PARTIALLY_PAID"].includes(order.payment.status)) {
    return res.status(409).json({
      success: false,
      message: "This order has an online payment in progress or confirmed. Contact support before cancelling it.",
    });
  }
  const updated = await prisma.$transaction(async (tx) => {
    const cancellationPaymentCondition = status === "CANCELLED"
      ? {
        OR: [
          { payment: { is: null } },
          { payment: { is: { status: { in: ["PENDING", "FAILED"] } } } },
        ],
      }
      : {};
    const changed = await tx.order.updateMany({
      where: { id: order.id, status: order.status, ...cancellationPaymentCondition },
      data: { status },
    });
    if (changed.count !== 1) {
      const error = new Error(status === "CANCELLED"
        ? "Payment status changed; reload and check your payment before cancelling"
        : "Order status changed; reload and retry");
      error.status = 409;
      throw error;
    }
    if (status === "CANCELLED") {
      for (const item of order.items) {
        await tx.product.update({ where: { id: item.productId }, data: { quantity: { increment: item.quantity } } });
      }
      if (order.delivery) {
        await tx.delivery.updateMany({
          where: { id: order.delivery.id, status: "PENDING" },
          data: { assignedPartnerId: null, partnerName: null },
        });
      }
    }
    return tx.order.findUnique({ where: { id: order.id }, include: orderInclude });
  });
  return res.json({ success: true, order: updated });
};

export const createComplaint = async (req, res) => {
  const { subject, description } = req.body || {};
  if (typeof subject !== "string" || !subject.trim()
    || typeof description !== "string" || !description.trim()) {
    return res.status(400).json({ success: false, message: "Subject and description are required" });
  }
  const order = await prisma.order.findUnique({ where: { id: req.params.id }, select: { id: true, buyerId: true } });
  if (!order) return res.status(404).json({ success: false, message: "Order not found" });
  if (order.buyerId !== req.user.id) return res.status(403).json({ success: false, message: "You can only report your own orders" });
  const complaint = await prisma.complaint.create({
    data: { orderId: order.id, reporterId: req.user.id, subject: subject.trim(), description: description.trim() },
  });
  return res.status(201).json({ success: true, complaint });
};
