import { useCallback, useEffect, useState } from "react";
import API from "../api/axios";
import LocationPicker from "../components/location/LocationPicker";
import SelectedAddress from "../components/location/SelectedAddress";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./SellerOrdersPage.css";

function SellerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [pickupSelections, setPickupSelections] = useState({});
  const [budgets, setBudgets] = useState({});
  const [pickerOrderId, setPickerOrderId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  const refresh = useCallback(async () => {
    const { data } = await API.get("/orders/seller");
    setOrders(data.orders || []);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    API.get("/orders/seller", { signal: controller.signal })
      .then(({ data }) => {
        if (active) setOrders(data.orders || []);
      })
      .catch((requestError) => {
        if (active && requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load seller orders.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  async function updateOrder(order, status) {
    setBusyId(order.id);
    setActionError("");
    setNotice("");
    try {
      await API.patch(`/orders/${order.id}/status`, { status });
      await refresh();
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || "Could not update this order.");
    } finally {
      setBusyId("");
    }
  }

  async function createDeliveryRequest(event, order) {
    event.preventDefault();
    const location = pickupSelections[order.id] || existingPickupLocation(order.delivery);
    const sellerBudget = Number(budgets[order.id] ?? order.delivery?.sellerBudget);
    if (!location?.formattedAddress || !Number.isFinite(sellerBudget) || sellerBudget <= 0
      || Math.abs(sellerBudget * 100 - Math.round(sellerBudget * 100)) > 1e-8) {
      setActionError("Select a pickup pin and enter a valid budget with up to two decimal places.");
      return;
    }

    setBusyId(order.id);
    setActionError("");
    setNotice("");
    try {
      await API.post(`/orders/${order.id}/delivery-request`, {
        pickupAddress: location.formattedAddress,
        pickupLatitude: location.latitude,
        pickupLongitude: location.longitude,
        sellerBudget,
      });
      await refresh();
      setPickupSelections((current) => {
        const next = { ...current };
        delete next[order.id];
        return next;
      });
      setNotice(`Pickup location and delivery budget published for order #${order.id.slice(0, 8).toUpperCase()}.`);
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || "Could not publish the delivery request.");
    } finally {
      setBusyId("");
    }
  }

  async function selectOffer(order, offer) {
    setBusyId(order.id);
    setActionError("");
    setNotice("");
    try {
      await API.post(`/orders/${order.id}/delivery-offers/${offer.id}/select`);
      await refresh();
      setNotice(`Selected ${offer.partner.name}'s bid for order #${order.id.slice(0, 8).toUpperCase()}. The buyer must approve the fare.`);
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || "Could not select this delivery bid.");
    } finally {
      setBusyId("");
    }
  }

  if (loading) return <p className="route-page-state" role="status">Loading seller orders…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="seller-orders-page">
      {actionError && <p className="route-page-error" role="alert">{actionError}</p>}
      {notice && <p className="seller-orders-notice" role="status">{notice}</p>}
      {orders.length === 0 ? <p className="route-page-empty">Incoming orders will appear here.</p> : (
        <div className="seller-orders-list">
          {orders.map((order) => {
            const delivery = order.delivery;
            const location = pickupSelections[order.id] || existingPickupLocation(delivery);
            const budget = budgets[order.id] ?? (delivery?.sellerBudget == null ? "" : String(delivery.sellerBudget));
            const hasRequest = delivery?.sellerBudget != null;

            return (
              <article className="seller-order-card" key={order.id}>
                <header className="seller-order-heading">
                  <div>
                    <strong>Order #{order.id.slice(0, 8).toUpperCase()}</strong>
                    <span>{new Date(order.createdAt).toLocaleDateString()} · {order.buyer?.name || "Buyer"}</span>
                  </div>
                  <span className={`route-status route-status-${order.status.toLowerCase()}`}>{order.status}</span>
                </header>
                <div className="seller-order-items">
                  {order.items?.map((item) => (
                    <p key={item.id}>
                      <span>{item.product?.name || "Product"} × {item.quantity}</span>
                      <strong>Rs. {(Number(item.unitPrice) * item.quantity).toLocaleString()}</strong>
                    </p>
                  ))}
                </div>
                <div className="seller-order-meta">
                  <span>{order.pickup ? "Buyer pickup" : order.deliveryAddress}</span>
                  <strong>Total Rs. {Number(order.totalAmount).toLocaleString()}</strong>
                </div>

                {order.status === "PENDING" && (
                  <button className="route-action-button" type="button" disabled={busyId === order.id} onClick={() => updateOrder(order, "CONFIRMED")}>
                    {busyId === order.id ? "Updating…" : "Confirm order"}
                  </button>
                )}
                {order.status === "CONFIRMED" && order.pickup && (
                  <button className="route-action-button" type="button" disabled={busyId === order.id} onClick={() => updateOrder(order, "PROCESSING")}>
                    {busyId === order.id ? "Updating…" : "Mark order as preparing"}
                  </button>
                )}
                {order.status === "CONFIRMED" && !order.pickup && (
                  <div className="seller-delivery-setup">
                    <h3>Prepare for delivery</h3>
                    <p>Set the seller pickup pin and maximum delivery fee. Nearby delivery partners can then submit bids.</p>
                    <SelectedAddress location={location} label="Seller pickup location" compact />
                    <button className="seller-secondary-button" type="button" onClick={() => setPickerOrderId(order.id)}>
                      {location ? "Change pickup pin" : "Choose pickup pin"}
                    </button>
                    <form className="seller-delivery-budget-form" onSubmit={(event) => createDeliveryRequest(event, order)}>
                      <label>
                        Maximum delivery budget (Rs.)
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={budget}
                          onChange={(event) => setBudgets((current) => ({ ...current, [order.id]: event.target.value }))}
                          required
                        />
                      </label>
                      <button className="route-action-button" type="submit" disabled={busyId === order.id || !location}>
                        {busyId === order.id ? "Publishing…" : "Publish delivery request"}
                      </button>
                    </form>
                  </div>
                )}
                {order.status === "PROCESSING" && hasRequest && (
                  <div className="seller-delivery-setup">
                    <h3>Delivery bids</h3>
                    <p>Pickup: {delivery.pickupAddress} · Seller budget: Rs. {Number(delivery.sellerBudget).toLocaleString()}</p>
                    {delivery.assignedPartner ? (
                      <p className="seller-selected-offer">
                        Selected {delivery.assignedPartner.name} · Rs. {Number(delivery.finalFee).toLocaleString()} ·
                        {" "}{delivery.buyerAcceptedFee ? "buyer approved" : "waiting for buyer approval"}
                      </p>
                    ) : delivery.offers?.length ? (
                      <div className="seller-offers-list">
                        {delivery.offers.map((offer) => (
                          <div className="seller-offer-row" key={offer.id}>
                            <span><strong>{offer.partner.name}</strong><small>Rs. {Number(offer.amount).toLocaleString()}</small></span>
                            <button
                              className="route-action-button"
                              type="button"
                              disabled={busyId === order.id}
                              onClick={() => selectOffer(order, offer)}
                            >
                              {busyId === order.id ? "Selecting…" : "Select bid"}
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : <p>Waiting for delivery partners to bid.</p>}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      {pickerOrderId && (
        <LocationPicker
          initialLocation={pickupSelections[pickerOrderId] || existingPickupLocation(orders.find((order) => order.id === pickerOrderId)?.delivery)}
          title="Set seller pickup location"
          description="Select the exact place where the delivery partner should collect the order."
          confirmLabel="Confirm pickup location"
          addressLabel="Selected seller pickup location"
          onConfirm={(location) => {
            setPickupSelections((current) => ({ ...current, [pickerOrderId]: location }));
            setPickerOrderId("");
          }}
          onClose={() => setPickerOrderId("")}
        />
      )}
    </section>
  );
}

function existingPickupLocation(delivery) {
  if (!delivery?.pickupAddress || delivery.pickupLatitude == null || delivery.pickupLongitude == null) return null;
  return {
    formattedAddress: delivery.pickupAddress,
    latitude: Number(delivery.pickupLatitude),
    longitude: Number(delivery.pickupLongitude),
  };
}

export default SellerOrdersPage;
