import { useCallback, useEffect, useMemo, useState } from "react";
import { CartContext, CART_KEY } from "./cartStore";

function readCart() {
  const stored = localStorage.getItem(CART_KEY);
  if (!stored) return [];

  try {
    const items = JSON.parse(stored);
    if (!Array.isArray(items)) throw new Error("Cart data must be a list.");
    return items;
  } catch {
    localStorage.removeItem(CART_KEY);
    return [];
  }
}

function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((product, quantity = product?.minOrderQty || 1) => {
    if (!product?.id || !Number.isInteger(quantity) || quantity < (product.minOrderQty || 1)) {
      return { success: false, message: "Choose a valid product quantity." };
    }
    const expiry = new Date(product.expiryDate);
    if (Number.isNaN(expiry.getTime()) || expiry <= new Date() || product.status !== "ACTIVE") {
      return { success: false, message: "This product is no longer available." };
    }
    if (!Number.isInteger(product.quantity) || product.quantity < 1) {
      return { success: false, message: "This product is out of stock." };
    }

    const existing = items.find((item) => item.product.id === product.id);
    const nextQuantity = (existing?.quantity || 0) + quantity;
    if (nextQuantity > product.quantity) {
      return { success: false, message: "Requested quantity exceeds available stock." };
    }
    if (existing) {
      setItems(items.map((item) =>
        item.product.id === product.id ? { ...item, quantity: nextQuantity } : item
      ));
    } else {
      setItems([...items, { product, quantity }]);
    }
    return { success: true, message: "" };
  }, [items]);

  const updateQuantity = useCallback((productId, quantity) => {
    if (!Number.isInteger(quantity) || quantity < 1) return false;
    const existing = items.find((item) => item.product.id === productId);
    if (!existing || quantity < (existing.product.minOrderQty || 1) || quantity > existing.product.quantity) return false;
    setItems(items.map((item) =>
      item.product.id === productId ? { ...item, quantity } : item
    ));
    return true;
  }, [items]);

  const removeItem = useCallback((productId) => {
    setItems((current) => current.filter((item) => item.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const total = items.reduce((sum, item) => {
    const wholesalePrice = item.product.wholesalePrice;
    const isWholesale = wholesalePrice !== null && wholesalePrice !== undefined
      && item.quantity >= (item.product.minOrderQty || 1);
    const unitPrice = Number(isWholesale ? wholesalePrice : item.product.price);
    return sum + unitPrice * item.quantity;
  }, 0);

  const value = useMemo(
    () => ({ items, itemCount, total, addItem, updateQuantity, removeItem, clearCart }),
    [items, itemCount, total, addItem, updateQuantity, removeItem, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export default CartProvider;
