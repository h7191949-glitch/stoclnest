import { useState } from "react";
import API from "../../api/axios";
import "./DeliveryStatusActions.css";

const nextAction = {
  PENDING: { status: "PICKED_UP", label: "Accept & mark picked up" },
  PICKED_UP: { status: "IN_TRANSIT", label: "Start delivery" },
  IN_TRANSIT: { status: "DELIVERED", label: "Mark delivered" },
};

function DeliveryStatusActions({ delivery, onUpdated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const action = nextAction[delivery.status];

  async function updateStatus() {
    if (!action) return;
    setBusy(true);
    setError("");
    try {
      await API.patch(`/delivery/${delivery.id}/status`, { status: action.status });
      await onUpdated();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update delivery status.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="delivery-status-actions">
      {action ? (
        <button disabled={busy} onClick={updateStatus}>{busy ? "Updating…" : action.label}</button>
      ) : <span className="delivery-complete-label">Delivered</span>}
      {error && <span className="delivery-action-error" role="alert">{error}</span>}
    </div>
  );
}

export default DeliveryStatusActions;
