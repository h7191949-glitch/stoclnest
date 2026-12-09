
import { useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingCart, Clock } from "lucide-react";
import { useCart } from "../../context/useCart";
import "./ProductCard.css";

function ProductCard({ product }) {
  const [added, setAdded] = useState(false);
  const [message, setMessage] = useState("");
  const { addItem } = useCart();
  function addToCart() {
    const result = addItem(product);
    setMessage(result.message);
    if (result.success) setAdded(true);
  }

  return (
    <div className="product-card">
      <Link to={`/products/${product.id}`} className="product-image" aria-label={`View ${product.name}`}>
        {product.image
          ? <img src={product.image} alt="" loading="lazy" />
          : <span aria-hidden="true">🛍️</span>}
      </Link>

      <div className="product-info">
        <Link to={`/products/${product.id}`} className="product-title"><h3>{product.name}</h3></Link>
        <p className="expiry-info"><Clock size={13} /> Expiry: {new Date(product.expiryDate).toLocaleDateString()}</p>
        <p className="product-stock">{product.quantity} in stock · Min. {product.minOrderQty || 1}</p>
        <div className="product-price">
          {product.originalPrice > product.price && <del>Rs. {product.originalPrice}</del>}
          <strong>Rs. {product.price}</strong>
        </div>
        {message && <span className="product-message" role={added ? "status" : "alert"}>{message}</span>}
        <button className="add-cart-btn" onClick={addToCart} disabled={added || product.quantity < 1}>
          <ShoppingCart size={15} /> {added ? "Added to Cart" : "Add to Cart"}
        </button>
      </div>
      {product.originalPrice > product.price && (
        <span className="discount-badge">-{Math.round((1 - product.price / product.originalPrice) * 100)}%</span>
      )}
      {product.nearExpiry && (
        <span className="near-expiry-badge">Near expiry</span>
      )}
    </div>
  );
}

export default ProductCard;
