import prisma from "../src/config/prisma.js";

const productInclude = {
  category: true,
  seller: { select: { id: true, name: true, sellerVerified: true } },
};

const presentProduct = (product) => {
  const now = new Date();
  const expiry = new Date(product.expiryDate);
  return {
    ...product,
    nearExpiry: expiry > now && expiry <= new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
  };
};

const parseNumber = (value) => {
  if (value === undefined || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const numericInput = (value) => {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return NaN;
  return Number(value);
};

const validExpiry = (value) => {
  const expiry = new Date(value);
  return Number.isFinite(expiry.getTime()) && expiry > new Date() ? expiry : null;
};

export const listCategories = async (_req, res) => {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return res.json({ success: true, categories });
};

export const listProducts = async (req, res) => {
  const minPrice = parseNumber(req.query.minPrice);
  const maxPrice = parseNumber(req.query.maxPrice);
  const limit = parseNumber(req.query.limit);
  const sort = req.query.sort === undefined ? "newest" : String(req.query.sort);
  if (minPrice === null || maxPrice === null || limit === null
    || !["newest", "expiryDate"].includes(sort)
    || (minPrice !== undefined && minPrice < 0)
    || (maxPrice !== undefined && maxPrice < 0)
    || (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)
    || (limit !== undefined && (!Number.isInteger(limit) || limit < 1))) {
    return res.status(400).json({ success: false, message: "Invalid product filters" });
  }
  const products = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      expiryDate: { gt: new Date() },
      quantity: { gt: 0 },
      seller: { is: { isActive: true, sellerVerified: true, sellerActive: true } },
      ...(req.query.categoryId ? { categoryId: String(req.query.categoryId) } : {}),
      ...(req.query.search ? {
        OR: [
          { name: { contains: String(req.query.search), mode: "insensitive" } },
          { description: { contains: String(req.query.search), mode: "insensitive" } },
        ],
      } : {}),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? { price: { ...(minPrice !== undefined ? { gte: minPrice } : {}), ...(maxPrice !== undefined ? { lte: maxPrice } : {}) } }
        : {}),
    },
    include: productInclude,
    orderBy: sort === "expiryDate" ? { expiryDate: "asc" } : { createdAt: "desc" },
    take: limit === undefined ? 50 : Math.min(limit, 100),
  });
  return res.json({ success: true, products: products.map(presentProduct) });
};

export const getProduct = async (req, res) => {
  const product = await prisma.product.findFirst({
    where: {
      id: req.params.id,
      status: "ACTIVE",
      expiryDate: { gt: new Date() },
      seller: { is: { isActive: true, sellerVerified: true, sellerActive: true } },
    },
    include: productInclude,
  });
  if (!product) return res.status(404).json({ success: false, message: "Product not found" });
  return res.json({ success: true, product: presentProduct(product) });
};

export const listMyProducts = async (req, res) => {
  const products = await prisma.product.findMany({
    where: { sellerId: req.user.id },
    include: productInclude,
    orderBy: { createdAt: "desc" },
  });
  return res.json({ success: true, products: products.map(presentProduct) });
};

export const createProduct = async (req, res) => {
  const {
    name, description, image, price, originalPrice, wholesalePrice, quantity,
    minOrderQty = 1, expiryDate, categoryId,
  } = req.body || {};
  const parsedExpiry = validExpiry(expiryDate);
  const parsedPrice = numericInput(price);
  const parsedQuantity = numericInput(quantity);
  const parsedMinOrderQty = numericInput(minOrderQty);
  const parsedOriginalPrice = originalPrice === undefined || originalPrice === null ? null : numericInput(originalPrice);
  const parsedWholesalePrice = wholesalePrice === undefined || wholesalePrice === null ? null : numericInput(wholesalePrice);
  if (typeof name !== "string" || !name.trim()
    || typeof categoryId !== "string" || !categoryId
    || !parsedExpiry
    || !Number.isFinite(parsedPrice) || parsedPrice <= 0
    || !Number.isInteger(parsedQuantity) || parsedQuantity < 0
    || !Number.isInteger(parsedMinOrderQty) || parsedMinOrderQty < 1
    || (parsedOriginalPrice !== null && (!Number.isFinite(parsedOriginalPrice) || parsedOriginalPrice <= 0))
    || (parsedWholesalePrice !== null && (!Number.isFinite(parsedWholesalePrice) || parsedWholesalePrice < 0))
    || (description !== undefined && description !== null && typeof description !== "string")
    || (image !== undefined && image !== null && typeof image !== "string")) {
    return res.status(400).json({ success: false, message: "Invalid product details; expiry must be in the future" });
  }
  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) return res.status(400).json({ success: false, message: "Category not found" });
  const product = await prisma.product.create({
    data: {
      name: name.trim(),
      description: typeof description === "string" ? description.trim() : null,
      image: typeof image === "string" ? image.trim() : null,
      price: parsedPrice,
      originalPrice: parsedOriginalPrice,
      wholesalePrice: parsedWholesalePrice,
      quantity: parsedQuantity,
      minOrderQty: parsedMinOrderQty,
      expiryDate: parsedExpiry,
      categoryId,
      sellerId: req.user.id,
      status: "PENDING",
    },
    include: productInclude,
  });
  return res.status(201).json({ success: true, product: presentProduct(product) });
};

export const updateProduct = async (req, res) => {
  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product) return res.status(404).json({ success: false, message: "Product not found" });
  if (product.sellerId !== req.user.id) return res.status(403).json({ success: false, message: "You do not own this product" });

  const data = {};
  const body = req.body || {};
  for (const field of ["name", "description", "image"]) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      if (body[field] !== null && typeof body[field] !== "string") {
        return res.status(400).json({ success: false, message: `Invalid ${field}` });
      }
      if (field === "name" && (typeof body[field] !== "string" || !body[field].trim())) {
        return res.status(400).json({ success: false, message: "Product name cannot be empty" });
      }
      data[field] = field === "name" ? body[field].trim() : body[field]?.trim() || null;
    }
  }
  for (const field of ["price", "originalPrice", "wholesalePrice"]) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      const value = body[field] === null && field !== "price" ? null : numericInput(body[field]);
      if (value !== null && (!Number.isFinite(value) || value < (field === "price" || field === "originalPrice" ? Number.EPSILON : 0))) {
        return res.status(400).json({ success: false, message: `Invalid ${field}` });
      }
      data[field] = value;
    }
  }
  for (const field of ["quantity", "minOrderQty"]) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      const value = numericInput(body[field]);
      if (!Number.isInteger(value) || value < (field === "minOrderQty" ? 1 : 0)) {
        return res.status(400).json({ success: false, message: `Invalid ${field}` });
      }
      data[field] = value;
    }
  }
  if (Object.prototype.hasOwnProperty.call(body, "expiryDate")) {
    const expiry = validExpiry(body.expiryDate);
    if (!expiry) return res.status(400).json({ success: false, message: "Expiry date must be in the future" });
    data.expiryDate = expiry;
    data.status = "PENDING";
  }
  if (Object.prototype.hasOwnProperty.call(body, "categoryId")) {
    const category = await prisma.category.findUnique({ where: { id: body.categoryId } });
    if (!category) return res.status(400).json({ success: false, message: "Category not found" });
    data.categoryId = body.categoryId;
  }
  if (Object.keys(data).length === 0) return res.status(400).json({ success: false, message: "No editable fields supplied" });
  const updated = await prisma.product.update({ where: { id: product.id }, data, include: productInclude });
  return res.json({ success: true, product: presentProduct(updated) });
};

export const deleteProduct = async (req, res) => {
  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product) return res.status(404).json({ success: false, message: "Product not found" });
  if (product.sellerId !== req.user.id) return res.status(403).json({ success: false, message: "You do not own this product" });
  const updated = await prisma.product.update({ where: { id: product.id }, data: { status: "INACTIVE" } });
  return res.json({ success: true, product: presentProduct(updated) });
};
