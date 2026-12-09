import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "../../context/useCart";
import "./CartContent.css";

function CartContent({ browseHref = "/shop" }) {
  const { items, total, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  return (
    <div className="cart-content">
      {items.length === 0 ? (
        <div className="cart-empty">
          <p>Your cart is empty.</p>
          <Link to={browseHref}>Browse products</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {items.map(({ product, quantity }) => (
              <article className="cart-item" key={product.id}>
                <div className="cart-item-image">
                  {product.image ? <img src={product.image} alt="" /> : <span aria-hidden="true">🛍️</span>}
                </div>
                <div className="cart-item-info">
                  <h2>{product.name}</h2>
                  <p>
                    Rs. {Number(product.wholesalePrice != null && quantity >= (product.minOrderQty || 1)
                      ? product.wholesalePrice
                      : product.price).toLocaleString()} each · {product.quantity} available
                  </p>
                  <div className="quantity-control">
                    <button
                      aria-label={`Decrease ${product.name} quantity`}
                      disabled={quantity <= 1}
                      onClick={() => updateQuantity(product.id, quantity - 1)}
                    ><Minus size={14} /></button>
                    <span>{quantity}</span>
                    <button
                      aria-label={`Increase ${product.name} quantity`}
                      disabled={quantity >= product.quantity}
                      onClick={() => updateQuantity(product.id, quantity + 1)}
                    ><Plus size={14} /></button>
                  </div>
                </div>
                <strong className="cart-line-total">
                  Rs. {(Number(product.wholesalePrice != null && quantity >= (product.minOrderQty || 1)
                    ? product.wholesalePrice
                    : product.price) * quantity).toLocaleString()}
                </strong>
                <button className="remove-cart-item" aria-label={`Remove ${product.name}`} onClick={() => removeItem(product.id)}>
                  <Trash2 size={17} />
                </button>
              </article>
            ))}
          </div>
          <aside className="cart-summary">
            <h2>Order Summary</h2>
            <p><span>Subtotal</span><strong>Rs. {total.toLocaleString()}</strong></p>
            <p><span>Delivery</span><strong>Calculated at checkout</strong></p>
            <button onClick={() => navigate("/checkout")}>Continue to Checkout</button>
          </aside>
        </div>
      )}
    </div>
  );
}

export default CartContent;
