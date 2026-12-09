
import prisma from "../src/config/prisma.js";
import { Prisma } from "../src/generated/prisma/client.ts";
import { hasAtMostTwoDecimalPlaces } from "../utils/money.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  isActive: user.isActive,
  sellerVerified: user.sellerVerified,
  sellerActive: user.sellerActive,
  address: user.address,
  pickupAddress: user.pickupAddress,
  wholesaleAdvancePercent: user.wholesaleAdvancePercent,
  createdAt: user.createdAt,
});

const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    const error = new Error("Authentication is not configured");
    error.status = 503;
    throw error;
  }
  return jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

export const signup = async (req, res) => {
  try {
    const body = req.body || {};
    const { name, email, password, phone, role, pickupAddress } = body;

    if (typeof name !== "string" || !name.trim()
      || typeof email !== "string" || !email.trim()
      || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      || typeof password !== "string") {
      return res.status(400).json({ success: false, message: "Name, email and password are required" });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
    }

    const userRole = role || "BUYER";

    if (!["BUYER", "SELLER", "DELIVERY_PARTNER"].includes(userRole)) {
      return res.status(400).json({ success: false, message: "Invalid account type" });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(503).json({ success: false, message: "Authentication is not configured" });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (existingUser) {
      return res.status(409).json({ success: false, message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: hashedPassword,
        phone: typeof phone === "string" ? phone.trim() : null,
        role: userRole,
        ...(typeof body.address === "string" ? { address: body.address.trim() } : {}),
        ...(userRole === "SELLER" && typeof pickupAddress === "string"
          ? { pickupAddress: pickupAddress.trim() }
          : {}),
      },
    });

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: publicUser(user),
    });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    if (error.code === "P2002") return res.status(409).json({ success: false, message: "Email already registered" });
    res.status(500).json({
      success: false,
      message: "Signup failed",
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }
    if (!process.env.JWT_SECRET) {
      return res.status(503).json({ success: false, message: "Authentication is not configured" });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: "This account is inactive" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const token = generateToken(user);

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: publicUser(user),
    });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
};

export const me = async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  return res.json({ success: true, user: publicUser(user) });
};

export const logout = (_req, res) => res.json({
  success: true,
  message: "Logged out. Remove the bearer token from the client.",
});

export const updateProfile = async (req, res) => {
  const body = req.body || {};
  const { name, phone, address } = body;
  const data = {};
  if (Object.prototype.hasOwnProperty.call(body, "name")) {
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ success: false, message: "Name cannot be empty" });
    }
    data.name = name.trim();
  }
  for (const field of ["phone", "address"]) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      if (body[field] !== null && typeof body[field] !== "string") {
        return res.status(400).json({ success: false, message: `Invalid ${field}` });
      }
      data[field] = body[field]?.trim() || null;
    }
  }
  if (Object.prototype.hasOwnProperty.call(body, "pickupAddress")) {
    if (req.user.role !== "SELLER") {
      return res.status(403).json({ success: false, message: "Only sellers can update a pickup address" });
    }
    if (body.pickupAddress !== null && typeof body.pickupAddress !== "string") {
      return res.status(400).json({ success: false, message: "Invalid pickupAddress" });
    }
    data.pickupAddress = body.pickupAddress?.trim() || null;
  }
  if (Object.prototype.hasOwnProperty.call(body, "wholesaleAdvancePercent")) {
    if (req.user.role !== "SELLER") {
      return res.status(403).json({ success: false, message: "Only sellers can update their wholesale payment policy" });
    }
    const percentage = Number(body.wholesaleAdvancePercent);
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100
      || !hasAtMostTwoDecimalPlaces(percentage)) {
      return res.status(400).json({ success: false, message: "Advance percentage must be from 0 to 100 with up to two decimals" });
    }
    data.wholesaleAdvancePercent = new Prisma.Decimal(percentage).toDecimalPlaces(2);
  }
  if (Object.keys(data).length === 0) {
    return res.status(400).json({ success: false, message: "No editable profile fields supplied" });
  }
  const user = await prisma.user.update({ where: { id: req.user.id }, data });
  return res.json({ success: true, user: publicUser(user) });
};
