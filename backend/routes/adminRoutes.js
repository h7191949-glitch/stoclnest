import express from "express";
import {
  assignDelivery,
  createDeliveryPartner,
  getSummary,
  listAdminOrders,
  listAdminProducts,
  listComplaints,
  listPendingProducts,
  listPendingSellers,
  listUsers,
  updateAdminOrderStatus,
  updateComplaintStatus,
  updateProductStatus,
  updateSellerStatus,
  updateUserStatus,
} from "../controllers/adminController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();
router.use(authenticate, authorize("ADMIN"));

router.get("/summary", getSummary);
router.get("/users", listUsers);
router.patch("/users/:id/status", updateUserStatus);
router.get("/sellers/pending", listPendingSellers);
router.patch("/sellers/:id/status", updateSellerStatus);
router.post("/delivery-partners", createDeliveryPartner);
router.get("/products", listAdminProducts);
router.get("/products/pending", listPendingProducts);
router.patch("/products/:id/status", updateProductStatus);
router.get("/orders", listAdminOrders);
router.patch("/orders/:id/status", updateAdminOrderStatus);
router.patch("/orders/:id/assign-delivery", assignDelivery);
router.get("/complaints", listComplaints);
router.patch("/complaints/:id/status", updateComplaintStatus);

export default router;
