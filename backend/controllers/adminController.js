import bcrypt from "bcryptjs";
import prisma from "../src/config/prisma.js";
import { hasAtMostTwoDecimalPlaces } from "../utils/money.js";
import { publicUser } from "./authController.js";

export const getSummary = async (_req, res) => {
  const [users, totalSellers, totalProducts, totalOrders, sellersPending, productsPending, orders, complaints, revenue, rescuedUnits] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: "SELLER" } }),
    prisma.product.count(),
    prisma.order.count(),
    prisma.user.count({ where: { role: "SELLER", sellerVerified: false, sellerActive: true } }),
    prisma.product.count({ where: { status: "PENDING" } }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.complaint.count({ where: { status: { in: ["OPEN", "IN_REVIEW"] } } }),
    prisma.order.aggregate({ where: { status: { not: "CANCELLED" } }, _sum: { totalAmount: true } }),
    prisma.orderItem.aggregate({
      where: { order: { is: { status: { not: "CANCELLED" } } } },
      _sum: { quantity: true },
    }),
  ]);
  return res.json({
    success: true,
    summary: {
      users,
      totalUsers: users,
      totalSellers,
      totalProducts,
      totalOrders,
      totalStockRescued: rescuedUnits._sum.quantity || 0,
      sellersPending,
      productsPending,
      complaintsOpen: complaints,
      orders: Object.fromEntries(orders.map((entry) => [entry.status, entry._count._all])),
      grossOrderValue: revenue._sum.totalAmount || 0,
    },
  });
};

export const listUsers = async (_req, res) => {
  const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" } });
  return res.json({ success: true, users: users.map(publicUser) });
};

export const listPendingSellers = async (_req, res) => {
  const sellers = await prisma.user.findMany({
    where: { role: "SELLER", sellerVerified: false, sellerActive: true },
    orderBy: { createdAt: "asc" },
  });
  return res.json({ success: true, sellers: sellers.map(publicUser) });
};

export const createDeliveryPartner = async (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (typeof name !== "string" || !name.trim()
    || typeof email !== "string" || !email.trim()
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    || typeof password !== "string" || password.length < 8
    || (phone !== undefined && phone !== null && typeof phone !== "string")) {
    return res.status(400).json({ success: false, message: "Valid name, email, and password (at least 8 characters) are required" });
  }
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) return res.status(409).json({ success: false, message: "Email already registered" });
  try {
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: await bcrypt.hash(password, 12),
        phone: typeof phone === "string" ? phone.trim() : null,
        role: "DELIVERY_PARTNER",
      },
    });
    return res.status(201).json({ success: true, user: publicUser(user) });
  } catch (error) {
    if (error.code === "P2002") return res.status(409).json({ success: false, message: "Email already registered" });
    throw error;
  }
};

export const updateUserStatus = async (req, res) => {
  const { isActive } = req.body || {};
  if (typeof isActive !== "boolean") {
    return res.status(400).json({ success: false, message: "isActive must be a boolean" });
  }
  if (req.params.id === req.user.id && !isActive) {
    return res.status(400).json({ success: false, message: "You cannot deactivate your own account" });
  }
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  const updated = await prisma.user.update({ where: { id: user.id }, data: { isActive } });
  return res.json({ success: true, user: publicUser(updated) });
};

export const updateSellerStatus = async (req, res) => {
  const seller = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!seller || seller.role !== "SELLER") return res.status(404).json({ success: false, message: "Seller not found" });
  const { verified, active } = req.body || {};
  if (typeof verified !== "boolean" && typeof active !== "boolean") {
    return res.status(400).json({ success: false, message: "Provide verified and/or active as a boolean" });
  }
  const updated = await prisma.user.update({
    where: { id: seller.id },
    data: {
      ...(typeof verified === "boolean" ? { sellerVerified: verified } : {}),
      ...(typeof active === "boolean" ? { sellerActive: active } : {}),
    },
  });
  return res.json({ success: true, user: publicUser(updated) });
};

export const listPendingProducts = async (_req, res) => {
  const products = await prisma.product.findMany({
    where: { status: "PENDING" },
    include: { category: true, seller: { select: { id: true, name: true, email: true, sellerVerified: true } } },
    orderBy: { createdAt: "asc" },
  });
  return res.json({ success: true, products });
};

export const listAdminProducts = async (_req, res) => {
  const products = await prisma.product.findMany({
    include: { category: true, seller: { select: { id: true, name: true, email: true, sellerVerified: true } } },
    orderBy: { createdAt: "desc" },
  });
  return res.json({ success: true, products });
};

export const updateProductStatus = async (req, res) => {
  const { status } = req.body || {};
  if (!["ACTIVE", "INACTIVE"].includes(status)) {
    return res.status(400).json({ success: false, message: "Product status must be ACTIVE or INACTIVE" });
  }
  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product) return res.status(404).json({ success: false, message: "Product not found" });
  if (status === "ACTIVE" && product.expiryDate <= new Date()) {
    return res.status(409).json({ success: false, message: "Expired products cannot be approved" });
  }
  const updated = await prisma.product.update({ where: { id: product.id }, data: { status } });
  return res.json({ success: true, product: updated });
};

export const listAdminOrders = async (_req, res) => {
  const orders = await prisma.order.findMany({
    include: {
      buyer: { select: { id: true, name: true, email: true } },
      items: { include: { product: { select: { id: true, name: true, sellerId: true } } } },
      delivery: { include: { assignedPartner: { select: { id: true, name: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json({ success: true, orders });
};

export const updateAdminOrderStatus = async (req, res) => {
  const { status } = req.body || {};
  const validStatuses = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
  if (!validStatuses.includes(status)) return res.status(400).json({ success: false, message: "Invalid order status" });

  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { delivery: true, items: true, payment: true },
  });
  if (!order) return res.status(404).json({ success: false, message: "Order not found" });

  const transitions = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PROCESSING", "CANCELLED"],
    PROCESSING: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["DELIVERED"],
  };
  if (!transitions[order.status]?.includes(status)) {
    return res.status(409).json({ success: false, message: "Invalid order status transition" });
  }
  if (status === "CANCELLED" && order.payment
    && ["PROCESSING", "PAID", "PARTIALLY_PAID"].includes(order.payment.status)) {
    return res.status(409).json({ success: false, message: "An order with an online payment in progress or confirmed cannot be cancelled without resolving its payment first" });
  }
  if (status === "CANCELLED" && order.delivery && order.delivery.status !== "PENDING") {
    return res.status(409).json({ success: false, message: "A delivery that has started cannot be cancelled" });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const changed = await tx.order.updateMany({
      where: {
        id: order.id,
        status: order.status,
        ...(status === "CANCELLED" ? {
          OR: [
            { payment: { is: null } },
            { payment: { is: { status: { in: ["PENDING", "FAILED"] } } } },
          ],
        } : {}),
      },
      data: { status },
    });
    if (changed.count !== 1) {
      const error = new Error(status === "CANCELLED"
        ? "Payment status changed; reload and check the transaction before cancelling"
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
    if (order.delivery && ["SHIPPED", "DELIVERED"].includes(status)) {
      await tx.delivery.update({
        where: { id: order.delivery.id },
        data: { status: status === "DELIVERED" ? "DELIVERED" : "IN_TRANSIT" },
      });
    }
    return tx.order.findUnique({
      where: { id: order.id },
      include: {
        buyer: { select: { id: true, name: true } },
        items: { include: { product: true } },
        delivery: true,
      },
    });
  });
  return res.json({ success: true, order: updated });
};

export const assignDelivery = async (req, res) => {
  const { partnerId, amount } = req.body || {};
  if (typeof partnerId !== "string" || !partnerId) {
    return res.status(400).json({ success: false, message: "partnerId is required" });
  }
  if (typeof amount !== "number" || amount <= 0 || !hasAtMostTwoDecimalPlaces(amount)) {
    return res.status(400).json({ success: false, message: "Enter a valid delivery fee with up to two decimal places" });
  }
  const partner = await prisma.user.findUnique({ where: { id: partnerId } });
  if (!partner || partner.role !== "DELIVERY_PARTNER" || !partner.isActive || !partner.sellerActive) {
    return res.status(400).json({ success: false, message: "Active delivery partner not found" });
  }
  const delivery = await prisma.delivery.findUnique({
    where: { orderId: req.params.id },
    include: { order: { select: { status: true } } },
  });
  if (!delivery) return res.status(404).json({ success: false, message: "Order or delivery not found" });
  if (delivery.order.status === "CANCELLED" || delivery.order.status === "DELIVERED") {
    return res.status(409).json({ success: false, message: "Order is no longer deliverable" });
  }
  if (delivery.order.status !== "PROCESSING" || !delivery.pickupAddress
    || delivery.pickupLatitude === null || delivery.pickupLongitude === null) {
    return res.status(409).json({ success: false, message: "Seller must prepare the order and set its pickup location first" });
  }
  if (delivery.sellerBudget !== null && amount > Number(delivery.sellerBudget)) {
    return res.status(400).json({ success: false, message: "Delivery fee cannot exceed the seller's budget" });
  }
  if (delivery.status !== "PENDING") return res.status(409).json({ success: false, message: "Delivery has already started" });
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const claimed = await tx.delivery.updateMany({
        where: {
          id: delivery.id,
          status: "PENDING",
          assignedPartnerId: delivery.assignedPartnerId,
        },
        data: {
          assignedPartnerId: partner.id,
          partnerName: partner.name,
          finalFee: amount,
          buyerAcceptedFee: false,
        },
      });
      if (claimed.count !== 1) {
        const error = new Error("Delivery assignment changed; reload and retry");
        error.status = 409;
        throw error;
      }
      await tx.deliveryOffer.updateMany({
        where: { deliveryId: delivery.id, status: { in: ["PENDING", "ACCEPTED"] } },
        data: { status: "REJECTED" },
      });
      await tx.deliveryOffer.upsert({
        where: { deliveryId_partnerId: { deliveryId: delivery.id, partnerId: partner.id } },
        create: { deliveryId: delivery.id, partnerId: partner.id, amount, status: "ACCEPTED" },
        update: { amount, status: "ACCEPTED" },
      });
      return tx.delivery.findUnique({
        where: { id: delivery.id },
        include: { order: true, assignedPartner: { select: { id: true, name: true } } },
      });
    });
    return res.json({ success: true, delivery: updated });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    throw error;
  }
};

export const listComplaints = async (_req, res) => {
  const complaints = await prisma.complaint.findMany({
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      order: { select: { id: true, status: true, totalAmount: true, buyerId: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json({ success: true, complaints });
};

export const updateComplaintStatus = async (req, res) => {
  const { status, response } = req.body || {};
  if (!["IN_REVIEW", "RESOLVED", "REJECTED", "OPEN"].includes(status)
    || (response !== undefined && response !== null && typeof response !== "string")) {
    return res.status(400).json({ success: false, message: "Invalid complaint status or response" });
  }
  const complaint = await prisma.complaint.findUnique({ where: { id: req.params.id } });
  if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
  const updated = await prisma.complaint.update({
    where: { id: complaint.id },
    data: { status, ...(response !== undefined ? { response: response?.trim() || null } : {}) },
  });
  return res.json({ success: true, complaint: updated });
};
