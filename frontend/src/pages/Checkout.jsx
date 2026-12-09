import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api/axios";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/useCart";
import LocationPicker from "../components/location/LocationPicker";
import SelectedAddress from "../components/location/SelectedAddress";
import Navbar from "../components/layout/Navbar";
import TopBar from "../components/layout/TopBar";
import Footer from "../components/layout/Footer";
import "./Checkout.css";

function Checkout() {
  const { user } = useAuth();
  const { items, total, clearCart } = useCart();
  const isWholesale = useMemo(
    () => items.some(({ product, quantity }) => product.wholesalePrice != null && quantity >= (product.minOrderQty || 1)),
    [items]
  );
  const [deliveryLocation, setDeliveryLocation] = useState(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [pickup, setPickup] = useState(false);
  const [paymentPreference, setPaymentPreference] = useState(isWholesale ? "ADVANCE_ONLINE" : "COD");
  const [quoteState, setQuoteState] = useState({ key: "", data: null, error: "" });
  const [onlineEnabled, setOnlineEnabled] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const paymentMethod = isWholesale && paymentPreference === "COD"
    ? "ADVANCE_ONLINE"
    : !isWholesale && paymentPreference === "ADVANCE_ONLINE"
      ? "COD"
      : paymentPreference;
  const quoteInput = useMemo(() => ({
    items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
    paymentMethod,
  }), [items, paymentMethod]);
  const quoteKey = useMemo(() => JSON.stringify(quoteInput), [quoteInput]);
  const quote = quoteState.key === quoteKey ? quoteState.data : null;
  const quoteError = quoteState.key === quoteKey ? quoteState.error : "";
  const quoteLoading = items.length > 0 && quoteState.key !== quoteKey;
  const advanceRequired = quote?.quotes?.some((entry) => entry.paymentMethod === "ADVANCE_ONLINE") || false;

  useEffect(() => {
    const controller = new AbortController();
    API.get("/payments/config", { signal: controller.signal })
      .then(({ data }) => setOnlineEnabled(Boolean(data.onlineEnabled)))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") setOnlineEnabled(false);
      })
      .finally(() => {
        if (!controller.signal.aborted) setConfigLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (items.length === 0) return undefined;
    const controller = new AbortController();
    API.post("/orders/quote", quoteInput, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setQuoteState({ key: quoteKey, data, error: "" });
      })
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setQuoteState({
            key: quoteKey,
            data: null,
            error: requestError.response?.data?.message || "Could not calculate the order total.",
          });
        }
      });
    return () => controller.abort();
  }, [items.length, quoteInput, quoteKey]);

  async function placeOrder(event) {
    event.preventDefault();
    if (!pickup && !deliveryLocation) {
      setError("Select and confirm your delivery location.");
      return;
    }
    if (!quote || quoteLoading || quoteError) {
      setError(quoteError || "Wait for the order total to finish calculating.");
      return;
    }
    if (Number(quote.amountDueNow) > 0 && !onlineEnabled) {
      setError("Online payments are not configured. Contact the store administrator before placing this order.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const { data } = await API.post("/orders", {
        items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        deliveryLocation,
        pickup,
        paymentMethod,
      });
      clearCart();
      const onlineOrders = (data.orders || []).filter((order) => order.paymentMethod !== "COD");
      if (onlineOrders.length > 0) {
        try {
          const checkout = await API.post("/payments/checkout", {
            orderIds: onlineOrders.map((order) => order.id),
            idempotencyKey: window.crypto.randomUUID(),
          });
          window.location.assign(checkout.data.checkoutUrl);
          return;
        } catch (paymentError) {
          navigate("/buyer/payments", {
            replace: true,
            state: { notice: paymentError.response?.data?.message || "Order placed. Online payment could not start; retry from My Payments." },
          });
          return;
        }
      }
      navigate("/buyer/orders", {
        replace: true,
        state: { notice: "Your order has been placed." },
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not place your order. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <TopBar />
      <Navbar />
      <main className="checkout-page">
        <h1>Checkout</h1>
        {items.length === 0 ? (
          <div className="checkout-empty">
            <p>Your cart is empty.</p>
            <Link to="/shop">Browse products</Link>
          </div>
        ) : (
          <div className="checkout-layout">
            <form className="checkout-form" onSubmit={placeOrder}>
              <h2>Delivery details</h2>
              <p>{user?.name} · {user?.email}</p>
              {!pickup && (
                <div className="checkout-location">
                  {deliveryLocation ? (
                    <SelectedAddress
                      location={deliveryLocation}
                      compact
                      onEdit={() => setShowLocationPicker(true)}
                    />
                  ) : (
                    <button className="checkout-location-button" type="button" onClick={() => setShowLocationPicker(true)}>
                      Select Delivery Location
                    </button>
                  )}
                  {!deliveryLocation && <p>Choose the drop-off point on the map before placing your order.</p>}
                </div>
              )}
              <label className="pickup-option">
                <input type="checkbox" checked={pickup} onChange={(event) => setPickup(event.target.checked)} />
                I will pick up this order from the seller
              </label>

              <fieldset className="checkout-payment-options">
                <legend>Payment method</legend>
                <label>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="COD"
                    checked={paymentMethod === "COD"}
                    disabled={advanceRequired}
                    onChange={() => setPaymentPreference("COD")}
                  />
                  <span><strong>Cash on Delivery</strong><small>Retail orders only when the seller does not require a wholesale advance.</small></span>
                </label>
                {isWholesale && (
                  <label>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="ADVANCE_ONLINE"
                      checked={paymentMethod === "ADVANCE_ONLINE"}
                      onChange={() => setPaymentPreference("ADVANCE_ONLINE")}
                    />
                    <span>
                      <strong>{quote && !advanceRequired ? "Cash on Delivery (no advance required)" : "Wholesale advance online"}</strong>
                      <small>{quote && !advanceRequired
                        ? "This seller has no wholesale advance policy; the order will use Cash on Delivery."
                        : "Pay the seller-configured advance now; the remaining balance stays due."}</small>
                    </span>
                  </label>
                )}
                <label>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="ONLINE"
                    checked={paymentMethod === "ONLINE"}
                    onChange={() => setPaymentPreference("ONLINE")}
                  />
                  <span><strong>Pay online with Safepay</strong><small>Available methods are shown by the merchant's Safepay checkout.</small></span>
                </label>
              </fieldset>
              {(!onlineEnabled || configLoading) && (
                <p className="checkout-payment-config">
                  {configLoading ? "Checking online payment availability…" : "Online payments are not configured for this store yet."}
                </p>
              )}
              {quoteError && <p className="checkout-error" role="alert">{quoteError}</p>}
              {quoteLoading && <p className="checkout-quote-loading" role="status">Calculating secure order totals…</p>}
              {quote && (
                <div className="checkout-payment-breakdown">
                  {quote.quotes.map((entry) => (
                    <div key={entry.sellerId}>
                      <span>{entry.paymentMethod === "ADVANCE_ONLINE"
                        ? `Wholesale advance (${entry.advancePercentage}%)`
                        : entry.isWholesale && Number(entry.advancePercentage) === 0
                          ? "Wholesale order (no advance required)"
                          : "Order amount"}</span>
                      <strong>Rs. {Number(entry.amountDueNow).toLocaleString()}</strong>
                      {entry.isWholesale && (
                        <small>
                          Advance Rs. {Number(entry.advanceAmount).toLocaleString()} · Balance after payment Rs. {Number(entry.remainingAmount).toLocaleString()}
                        </small>
                      )}
                    </div>
                  ))}
                  <div className="checkout-due-now">
                    <span>Pay now</span>
                    <strong>Rs. {Number(quote.amountDueNow).toLocaleString()}</strong>
                  </div>
                </div>
              )}
              {Number(quote?.amountDueNow || 0) > 0 && onlineEnabled && (
                <div className="payment-note">
                  <strong>Secure Safepay checkout</strong>
                  <span>StockNest never receives or stores your card details.</span>
                </div>
              )}
              {error && <p className="checkout-error" role="alert">{error}</p>}
              <button type="submit" disabled={loading || quoteLoading || configLoading || !quote}>
                {loading ? "Placing order…" : Number(quote?.amountDueNow || 0) > 0 ? "Place order & continue to payment" : "Place order"}
              </button>
            </form>

            <aside className="checkout-summary">
              <h2>Order summary</h2>
              {items.map(({ product, quantity }) => {
                const wholesale = product.wholesalePrice != null && quantity >= (product.minOrderQty || 1);
                const unitPrice = Number(wholesale ? product.wholesalePrice : product.price);
                return (
                  <p key={product.id}>
                    <span>{product.name} × {quantity}{wholesale ? " · wholesale" : ""}</span>
                    <strong>Rs. {(unitPrice * quantity).toLocaleString()}</strong>
                  </p>
                );
              })}
              <div><span>Order total (server calculated)</span><strong>Rs. {Number(quote?.totalAmount ?? total).toLocaleString()}</strong></div>
              {quote && <div><span>Due now</span><strong>Rs. {Number(quote.amountDueNow).toLocaleString()}</strong></div>}
            </aside>
          </div>
        )}
      </main>
      {showLocationPicker && (
        <LocationPicker
          initialLocation={deliveryLocation}
          onConfirm={(location) => {
            setDeliveryLocation(location);
            setShowLocationPicker(false);
          }}
          onClose={() => setShowLocationPicker(false)}
        />
      )}
      <Footer />
    </>
  );
}

export default Checkout;
