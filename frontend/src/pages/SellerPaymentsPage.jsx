import { useEffect, useState } from "react";
import API from "../api/axios";
import PaymentSummary from "../components/payments/PaymentSummary";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./PaymentsPages.css";

function SellerPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/payments/seller", { signal: controller.signal })
      .then(({ data }) => setPayments(data.payments || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load seller payment information.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading seller payments…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  const advanceReceived = payments.reduce((total, payment) => {
    if (!payment.order?.isWholesale) return total;
    return total + Math.min(Number(payment.amountPaid), Number(payment.advanceAmount));
  }, 0);
  const remaining = payments.reduce((total, payment) => total + Number(payment.remainingAmount || 0), 0);

  return (
    <section className="payments-page">
      <div className="payments-overview">
        <div><span>Wholesale advance received</span><strong>Rs. {advanceReceived.toLocaleString()}</strong></div>
        <div><span>Outstanding order balances</span><strong>Rs. {remaining.toLocaleString()}</strong></div>
      </div>
      {payments.length === 0 ? (
        <p className="route-page-empty">Payment details for your orders will appear here.</p>
      ) : (
        <div className="payments-page-list">
          {payments.map((payment) => <PaymentSummary payment={payment} key={payment.id} />)}
        </div>
      )}
      <p className="payments-privacy-note">Buyer payment credentials are never shown here.</p>
    </section>
  );
}

export default SellerPaymentsPage;
