
import "dotenv/config";
import express from "express";
import cors from "cors";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import prisma from "./src/config/prisma.js";
import authRoutes from "./routes/authRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import deliveryRoutes from "./routes/deliveryRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";

const app = express();

const allowedOrigins = new Set(
  [
    "https://stocknest-frontend.vercel.app",
    "https://stocknest-frontend-git-main-acma18.vercel.app",
    "https://stocknest-frontend-ro3psllno-acma18.vercel.app",
    "http://localhost:5173",
    process.env.FRONTEND_URL,
  ]
    .filter(Boolean)
    .map((origin) => new URL(origin).origin),
);

app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
}));
app.use(express.json({
  verify(req, _res, buffer) {
    if (req.originalUrl.startsWith("/api/payments/webhook/safepay")) {
      req.rawBody = Buffer.from(buffer);
    }
  },
}));

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/delivery", deliveryRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payments", paymentRoutes);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "StockNest Backend is running!",
  });
});

app.get("/favicon.ico", (req, res) => {
  res.status(204).end();
});

app.get("/test-db", async (req, res) => {
  try {
    await prisma.$connect();

    res.json({
      success: true,
      message: "StockNest Database Connected!",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use((error, _req, res, _next) => {
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600
    ? error.status
    : 500;
  res.status(status).json({
    success: false,
    message: status === 500 ? "Internal server error" : error.message,
  });
});

const PORT = process.env.PORT || 5000;

export default app;

const isDirectExecution = process.argv[1]
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectExecution) {
  app.listen(PORT, () => {
    console.log(`StockNest server running on port ${PORT}`);
  });
}
