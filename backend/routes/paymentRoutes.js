import express from "express";
import {
  createCheckout,
  getPaymentConfig,
  getPaymentTransaction,
  listAdminPayments,
  listBuyerPayments,
  listSellerPayments,
  safepayWebhook,
} from "../controllers/paymentController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.post("/webhook/safepay", safepayWebhook);
router.get("/config", authenticate, authorize("BUYER"), getPaymentConfig);
router.post("/checkout", authenticate, authorize("BUYER"), createCheckout);
router.get("/mine", authenticate, authorize("BUYER"), listBuyerPayments);
router.get("/seller", authenticate, authorize("SELLER"), listSellerPayments);
router.get("/admin", authenticate, authorize("ADMIN"), listAdminPayments);
router.get("/transactions/:id", authenticate, authorize("BUYER"), getPaymentTransaction);

export default router;
