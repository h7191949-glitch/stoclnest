import express from "express";
import {
  createComplaint,
  createDeliveryRequest,
  createOrder,
  acceptDeliveryFee,
  listBuyerOrders,
  listSellerOrders,
  rejectDeliveryFee,
  quoteOrder,
  selectDeliveryOffer,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();
router.use(authenticate);
router.post("/", authorize("BUYER"), createOrder);
router.post("/quote", authorize("BUYER"), quoteOrder);
router.get("/mine", authorize("BUYER"), listBuyerOrders);
router.get("/seller", authorize("SELLER"), listSellerOrders);
router.post("/:id/delivery-request", authorize("SELLER"), createDeliveryRequest);
router.post("/:id/delivery-offers/:offerId/select", authorize("SELLER"), selectDeliveryOffer);
router.post("/:id/delivery-fee/accept", authorize("BUYER"), acceptDeliveryFee);
router.post("/:id/delivery-fee/reject", authorize("BUYER"), rejectDeliveryFee);
router.patch("/:id/status", authorize("BUYER", "SELLER"), updateOrderStatus);
router.post("/:id/complaints", authorize("BUYER"), createComplaint);

export default router;
