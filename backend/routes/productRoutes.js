import express from "express";
import {
  createProduct,
  deleteProduct,
  getProduct,
  listMyProducts,
  listProducts,
  updateProduct,
} from "../controllers/productController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();
router.get("/", listProducts);
router.get("/mine", authenticate, authorize("SELLER"), listMyProducts);
router.post("/mine", authenticate, authorize("SELLER"), createProduct);
router.get("/:id", getProduct);
router.patch("/:id", authenticate, authorize("SELLER"), updateProduct);
router.delete("/:id", authenticate, authorize("SELLER"), deleteProduct);

export default router;
