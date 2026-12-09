import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, Boxes, CircleDollarSign, ClipboardList } from "lucide-react";
import API from "../api/axios";
import StatCard from "../components/dashboard/StatCard";
import "./SellerDashboard.css";

function SellerDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paymentError, setPaymentError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      API.get("/products/mine", { signal: controller.signal }),
      API.get("/orders/seller", { signal: controller.signal }),
    ])
      .then(([productsResponse, ordersResponse]) => {
        setProducts(productsResponse.data.products || []);
        setOrders(ordersResponse.data.orders || []);
      })
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load seller data.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    API.get("/payments/seller", { signal: controller.signal })
      .then(({ data }) => setPayments(data.payments || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setPaymentError(requestError.response?.data?.message || "Payment overview is unavailable.");
        }
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="seller-dashboard-state" role="status">Loading your seller dashboard…</p>;
  if (error) return <p className="seller-dashboard-error" role="alert">{error}</p>;

  const completedOrders = orders.filter((order) => order.status === "DELIVERED");
  const totalSales = completedOrders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
  const advanceReceived = payments.reduce((total, payment) => (
    payment.order?.isWholesale
      ? total + Math.min(Number(payment.amountPaid), Number(payment.advanceAmount))
      : total
  ), 0);
  const remainingBalance = payments.reduce((total, payment) => total + Number(payment.remainingAmount || 0), 0);

  return (
    <section className="seller-dashboard-page">
      <div className="dashboard-stat-grid">
        <StatCard icon={Boxes} label="Total Products" value={products.length} />
        <StatCard icon={ClipboardList} label="Total Orders" value={orders.length} />
        <StatCard icon={CircleDollarSign} label="Completed Sales" value={`Rs. ${totalSales.toLocaleString()}`} />
        <StatCard icon={BarChart3} label="Stock Listed" value={products.reduce((sum, product) => sum + product.quantity, 0)} detail="units available" />
      </div>
      <section className="seller-overview-links">
        <Link to="/seller/add-product">Add a product</Link>
        <Link to="/seller/products">Manage products</Link>
        <Link to="/seller/inventory">Review inventory</Link>
        <Link to="/seller/orders">Review incoming orders ({orders.length})</Link>
        <Link to="/seller/analytics">View sales analytics</Link>
      </section>
      <section className="seller-payment-overview">
        <div>
          <h2>Payment overview</h2>
          <p>Wholesale advances received and balances still outstanding on your orders.</p>
        </div>
        <div className="seller-payment-overview-values">
          <span>Advance received <strong>Rs. {advanceReceived.toLocaleString()}</strong></span>
          <span>Outstanding <strong>Rs. {remainingBalance.toLocaleString()}</strong></span>
        </div>
        {paymentError && <p className="seller-dashboard-error" role="alert">{paymentError}</p>}
        <Link className="seller-payment-overview-link" to="/seller/payments">View payment details</Link>
      </section>
    </section>
  );
}

export default SellerDashboard;
