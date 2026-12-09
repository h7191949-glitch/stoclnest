import jwt from "jsonwebtoken";
import prisma from "../src/config/prisma.js";

export const authenticate = async (req, res, next) => {
  const header = req.get("authorization") || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }
  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ success: false, message: "Authentication is not configured" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (_error) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
  if (!payload || typeof payload !== "object" || typeof payload.id !== "string") {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
  const user = await prisma.user.findUnique({ where: { id: payload.id } });
  if (!user || !user.isActive) return res.status(401).json({ success: false, message: "Invalid or expired token" });
  req.user = user;
  return next();
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: "You are not allowed to perform this action" });
  }
  if (["SELLER", "DELIVERY_PARTNER"].includes(req.user.role) && !req.user.sellerActive) {
    return res.status(403).json({ success: false, message: "This account is inactive" });
  }
  return next();
};
