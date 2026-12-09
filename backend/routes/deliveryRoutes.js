import express from "express";
import {
  listAvailableDeliveries,
  listMyDeliveries,
  submitDeliveryOffer,
  updateDeliveryStatus,
} from "../controllers/deliveryController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();
router.use(authenticate, authorize("DELIVERY_PARTNER"));
router.get("/available", listAvailableDeliveries);
router.get("/mine", listMyDeliveries);
router.post("/:id/offers", submitDeliveryOffer);
router.patch("/:id/status", updateDeliveryStatus);

export default router;
