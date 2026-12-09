import { useEffect, useState } from "react";
import API from "../api/axios";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./AdminDeliveryManagementPage.css";

const emptyPartner = { name: "", email: "", phone: "", password: "" };

function AdminDeliveryManagementPage() {
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedPartners, setSelectedPartners] = useState({});
  const [deliveryFees, setDeliveryFees] = useState({});
  const [partnerForm, setPartnerForm] = useState(emptyPartner);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  async function refresh() {
    const [usersResponse, ordersResponse] = await Promise.all([
      API.get("/admin/users"),
      API.get("/admin/orders"),
    ]);
    setUsers(usersResponse.data.users || []);
    setOrders(ordersResponse.data.orders || []);
  }

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    Promise.all([
      API.get("/admin/users", { signal: controller.signal }),
      API.get("/admin/orders", { signal: controller.signal }),
    ])
      .then(([usersResponse, ordersResponse]) => {
        if (!active) return;
        setUsers(usersResponse.data.users || []);
        setOrders(ordersResponse.data.orders || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load delivery management.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  async function createPartner(event) {
    event.preventDefault();
    setBusyId("create-partner");
    setError("");
    setNotice("");
    try {
      await API.post("/admin/delivery-partners", partnerForm);
      setPartnerForm(emptyPartner);
      await refresh();
      setNotice("Delivery partner created.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not create the delivery partner.");
    } finally {
      setBusyId("");
    }
  }

  async function assignPartner(order) {
    const partnerId = selectedPartners[order.id] || order.delivery?.assignedPartnerId;
    const fee = Number(deliveryFees[order.id] ?? order.delivery?.finalFee ?? order.delivery?.sellerBudget);
    if (!partnerId || !order.delivery || !Number.isFinite(fee) || fee <= 0
      || Math.abs(fee * 100 - Math.round(fee * 100)) > 1e-8) {
      setError("Select an active partner and enter a valid delivery fee.");
      return;
    }
    setBusyId(order.id);
    setError("");
    setNotice("");
    try {
      await API.post(`/admin/orders/${order.id}/assign-delivery`, { partnerId, amount: fee });
      await refresh();
      setNotice(`Delivery partner assigned to order #${order.id.slice(0, 8).toUpperCase()}.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not assign a delivery partner.");
    } finally {
      setBusyId("");
    }
  }

  if (loading) return <p className="route-page-state" role="status">Loading delivery management…</p>;

  const partners = users.filter((user) => user.role === "DELIVERY_PARTNER" && user.isActive);
  const deliverableOrders = orders.filter((order) => order.delivery);

  return (
    <section className="admin-delivery-management-page">
      {error && <p className="route-page-error" role="alert">{error}</p>}
      {notice && <p className="admin-delivery-notice" role="status">{notice}</p>}
      <section className="route-panel">
        <div className="route-panel-heading">
          <h2>Create a delivery partner</h2>
          <span>{partners.length} active partners</span>
        </div>
        <form className="admin-partner-form" onSubmit={createPartner}>
          <label>Name<input value={partnerForm.name} onChange={(event) => setPartnerForm({ ...partnerForm, name: event.target.value })} required maxLength={100} /></label>
          <label>Email<input type="email" value={partnerForm.email} onChange={(event) => setPartnerForm({ ...partnerForm, email: event.target.value })} required /></label>
          <label>Phone<input type="tel" value={partnerForm.phone} onChange={(event) => setPartnerForm({ ...partnerForm, phone: event.target.value })} maxLength={30} /></label>
          <label>Temporary password<input type="password" value={partnerForm.password} onChange={(event) => setPartnerForm({ ...partnerForm, password: event.target.value })} minLength={8} required /></label>
          <button type="submit" disabled={busyId === "create-partner"}>{busyId === "create-partner" ? "Creating…" : "Create partner"}</button>
        </form>
      </section>

      <section className="route-panel">
        <div className="route-panel-heading"><h2>Assign deliveries</h2><span>{deliverableOrders.length} delivery orders</span></div>
        {deliverableOrders.length === 0 ? (
          <p className="route-page-empty">Delivery orders will appear here after buyers place them.</p>
        ) : (
          <div className="route-table-wrap">
            <table className="route-table">
              <thead><tr><th>Order</th><th>Buyer</th><th>Order status</th><th>Delivery status</th><th>Partner</th><th>Fee (Rs.)</th><th>Action</th></tr></thead>
              <tbody>
                {deliverableOrders.map((order) => {
                  const locked = order.delivery.status !== "PENDING" || ["CANCELLED", "DELIVERED"].includes(order.status);
                  const assignedId = selectedPartners[order.id] || order.delivery.assignedPartnerId || "";
                  return (
                    <tr key={order.id}>
                      <td>#{order.id.slice(0, 8).toUpperCase()}</td>
                      <td>{order.buyer?.name || "Buyer"}</td>
                      <td>{order.status}</td>
                      <td>{order.delivery.status.replace("_", " ")}</td>
                      <td>
                        <select
                          className="admin-partner-select"
                          aria-label={`Partner for order ${order.id.slice(0, 8)}`}
                          value={assignedId}
                          onChange={(event) => setSelectedPartners({ ...selectedPartners, [order.id]: event.target.value })}
                          disabled={locked || partners.length === 0}
                        >
                          <option value="">Select partner</option>
                          {partners.map((partner) => <option value={partner.id} key={partner.id}>{partner.name}</option>)}
                        </select>
                      </td>
                      <td>
                        <input
                          className="admin-delivery-fee-input"
                          aria-label={`Delivery fee for order ${order.id.slice(0, 8)}`}
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={deliveryFees[order.id] ?? order.delivery.finalFee ?? order.delivery.sellerBudget ?? ""}
                          onChange={(event) => setDeliveryFees({ ...deliveryFees, [order.id]: event.target.value })}
                          disabled={locked}
                        />
                      </td>
                      <td>
                        <button className="route-action-button" disabled={locked || !assignedId || busyId === order.id} onClick={() => assignPartner(order)}>
                          {order.delivery.assignedPartner?.name && !selectedPartners[order.id] ? "Reassign" : "Assign"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}

export default AdminDeliveryManagementPage;
