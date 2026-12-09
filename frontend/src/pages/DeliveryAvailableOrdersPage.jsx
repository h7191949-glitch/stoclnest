import { useCallback, useEffect, useState } from "react";
import API from "../api/axios";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./DeliveryAvailableOrdersPage.css";

function DeliveryAvailableOrdersPage() {
  const [deliveries, setDeliveries] = useState([]);
  const [bidAmounts, setBidAmounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  const refresh = useCallback(async () => {
    const { data } = await API.get("/delivery/available");
    setDeliveries(data.deliveries || []);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    API.get("/delivery/available", { signal: controller.signal })
      .then(({ data }) => {
        if (active) setDeliveries(data.deliveries || []);
      })
      .catch((requestError) => {
        if (active && requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load available deliveries.");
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

  async function submitBid(event, delivery) {
    event.preventDefault();
    const rawAmount = bidAmounts[delivery.id] ?? "";
    const amount = Number(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isInteger(Math.round(amount * 100))
      || Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-8) {
      setError("Enter a valid bid with up to two decimal places.");
      return;
    }

    setBusyId(delivery.id);
    setError("");
    setNotice("");
    try {
      await API.post(`/delivery/${delivery.id}/offers`, { amount });
      setNotice(`Your Rs. ${amount.toLocaleString()} bid was submitted for order #${delivery.order.id.slice(0, 8).toUpperCase()}.`);
      try {
        await refresh();
      } catch (refreshError) {
        setError(`Your bid was submitted, but the list could not refresh: ${refreshError.response?.data?.message || "try again shortly."}`);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not submit your bid.");
    } finally {
      setBusyId("");
    }
  }

  if (loading) return <p className="route-page-state" role="status">Loading delivery requests…</p>;

  return (
    <section className="delivery-available-orders-page">
      {error && <p className="route-page-error" role="alert">{error}</p>}
      {notice && <p className="delivery-available-notice" role="status">{notice}</p>}
      <div className="route-panel">
        <div className="route-panel-heading">
          <h2>Delivery requests</h2>
          <span>{deliveries.length} accepting bids</span>
        </div>
        <p className="delivery-available-help">
          Review the seller’s pickup pin and maximum budget, then submit or update your delivery fee bid.
          Buyer contact and destination details stay private until the buyer approves a selected bid.
        </p>
        {deliveries.length === 0 ? (
          <p className="route-page-empty">No delivery requests are accepting bids right now. Check back soon.</p>
        ) : (
          <div className="route-table-wrap">
            <table className="route-table delivery-available-table">
              <thead>
                <tr><th>Order</th><th>Pickup point</th><th>Seller budget</th><th>Your bid</th><th>Action</th></tr>
              </thead>
              <tbody>
                {deliveries.map((delivery) => {
                  const order = delivery.order;
                  const itemCount = order.items.reduce((total, item) => total + item.quantity, 0);
                  const ownOffer = delivery.offers?.[0];
                  const latitude = Number(delivery.pickupLatitude);
                  const longitude = Number(delivery.pickupLongitude);
                  const mapUrl = Number.isFinite(latitude) && Number.isFinite(longitude)
                    ? `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`
                    : "";

                  return (
                    <tr key={delivery.id}>
                      <td>
                        <strong>#{order.id.slice(0, 8).toUpperCase()}</strong>
                        <small>{itemCount} item{itemCount === 1 ? "" : "s"} · {order.items.map((item) => item.product.name).join(", ")}</small>
                      </td>
                      <td>
                        <strong>{delivery.pickupAddress}</strong>
                        {mapUrl && <a className="delivery-map-link" href={mapUrl} target="_blank" rel="noreferrer">Open pickup pin</a>}
                      </td>
                      <td>Up to Rs. {Number(delivery.sellerBudget).toLocaleString()}</td>
                      <td>
                        <form id={`bid-form-${delivery.id}`} className="delivery-bid-form" onSubmit={(event) => submitBid(event, delivery)}>
                          <label className="visually-hidden" htmlFor={`bid-${delivery.id}`}>Your delivery fee bid</label>
                          <span>Rs.</span>
                          <input
                            id={`bid-${delivery.id}`}
                            type="number"
                            min="0.01"
                            max={Number(delivery.sellerBudget)}
                            step="0.01"
                            value={bidAmounts[delivery.id] ?? (ownOffer ? String(ownOffer.amount) : "")}
                            onChange={(event) => setBidAmounts((current) => ({ ...current, [delivery.id]: event.target.value }))}
                            placeholder="Your bid"
                            required
                          />
                        </form>
                      </td>
                      <td>
                        <button
                          className="delivery-accept-button"
                          type="submit"
                          form={`bid-form-${delivery.id}`}
                          disabled={Boolean(busyId)}
                        >
                          {busyId === delivery.id
                            ? "Submitting…"
                            : ownOffer ? "Update bid" : "Submit bid"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default DeliveryAvailableOrdersPage;
