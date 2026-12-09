import { useEffect, useState } from "react";
import API from "../api/axios";
import PaymentSummary from "../components/payments/PaymentSummary";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./PaymentsPages.css";

function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/payments/admin", { signal: controller.signal })
      .then(({ data }) => setPayments(data.payments || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load payment transactions.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading payment transactions…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  const totalOutstanding = payments.reduce((total, payment) => total + Number(payment.remainingAmount || 0), 0);
  const transactions = new Map();
  payments.forEach((payment) => {
    payment.allocations.forEach((allocation) => {
      if (allocation.transaction) transactions.set(allocation.transaction.id, allocation.transaction);
    });
  });
  const failedTransactions = [...transactions.values()].filter((transaction) => transaction.status === "FAILED").length;

  return (
    <section className="payments-page">
      <div className="payments-overview">
        <div><span>Orders</span><strong>{payments.length}</strong></div>
        <div><span>Transactions</span><strong>{transactions.size}</strong></div>
        <div><span>Outstanding balances</span><strong>Rs. {totalOutstanding.toLocaleString()}</strong></div>
        <div><span>Failed transactions</span><strong>{failedTransactions}</strong></div>
      </div>
      {payments.length === 0 ? (
        <p className="route-page-empty">No payment transactions have been recorded.</p>
      ) : (
        <div className="payments-page-list">
          {payments.map((payment) => (
            <PaymentSummary payment={payment} buyer={payment.buyer} showBuyer key={payment.id} />
          ))}
        </div>
      )}
    </section>
  );
}

export default AdminPaymentsPage;
