import { useCallback, useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import API from "../api/axios";
import PaymentSummary from "../components/payments/PaymentSummary";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./PaymentsPages.css";

function BuyerPaymentsPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const [payments, setPayments] = useState([]);
  const [onlineEnabled, setOnlineEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyPaymentId, setBusyPaymentId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(() => location.state?.notice || "");
  const transactionId = searchParams.get("transaction");
  const returnStatus = searchParams.get("return");

  const loadPayments = useCallback(async (signal) => {
    const { data } = await API.get("/payments/mine", { signal });
    setPayments(data.payments || []);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      API.get("/payments/mine", { signal: controller.signal }).then(({ data }) => {
        setPayments(data.payments || []);
      }),
      API.get("/payments/config", { signal: controller.signal }).then(({ data }) => {
        setOnlineEnabled(data.onlineEnabled === true);
      }),
    ])
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load your payment information.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!transactionId) return undefined;
    let active = true;
    let attempts = 0;
    let timer;

    const refresh = async () => {
      try {
        const { data } = await API.get(`/payments/transactions/${encodeURIComponent(transactionId)}`);
        if (!active) return;
        if (["PAID", "FAILED", "REFUNDED"].includes(data.transaction?.status)) {
          setNotice(data.transaction.status === "PAID"
            ? "Payment confirmed by the provider."
            : `The provider reports this payment as ${data.transaction.status.toLowerCase()}.`);
          await loadPayments();
          return;
        }
        setNotice("Payment is still pending provider confirmation.");
      } catch (requestError) {
        if (!active) return;
        setNotice(requestError.response?.data?.message || "Payment status is still being verified.");
      }
      attempts += 1;
      if (attempts < 10 && active) timer = window.setTimeout(refresh, 3000);
    };

    refresh();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loadPayments, transactionId]);

  const startCheckout = async (payment, payRemaining = false) => {
    setBusyPaymentId(payment.id);
    setError("");
    try {
      const { data } = await API.post("/payments/checkout", {
        orderIds: [payment.orderId],
        payRemaining,
        idempotencyKey: window.crypto.randomUUID(),
      });
      if (typeof data.checkoutUrl !== "string" || !data.checkoutUrl.startsWith("https://")) {
        throw new Error("The payment provider did not return a valid checkout link.");
      }
      window.location.assign(data.checkoutUrl);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not start online checkout.");
      setBusyPaymentId("");
    }
  };

  if (loading) return <p className="route-page-state" role="status">Loading your payment history…</p>;

  return (
    <section className="payments-page">
      {error && <p className="route-page-error" role="alert">{error}</p>}
      {(notice || (transactionId
        ? returnStatus === "cancelled"
          ? "Checkout was closed. Payment is not considered complete until the provider confirms it."
          : "Verifying the payment status with the provider…"
        : "")) && (
        <p className="payment-page-notice" role="status">
          {notice || (returnStatus === "cancelled"
            ? "Checkout was closed. Payment is not considered complete until the provider confirms it."
            : "Verifying the payment status with the provider…")}
        </p>
      )}
      {!onlineEnabled && (
        <p className="payment-page-notice">
          Online checkout is not enabled yet. You can still review your balances and Cash on Delivery orders here.
        </p>
      )}
      {payments.length === 0 ? (
        <p className="route-page-empty">Payment details will appear here after you place an order.</p>
      ) : (
        <div className="payments-page-list">
          {payments.map((payment) => {
            const advanceDue = payment.paymentMethod === "ADVANCE_ONLINE"
              ? Number(payment.advanceAmount) - Number(payment.amountPaid)
              : Number(payment.remainingAmount);
            const canPayAdvance = onlineEnabled
              && ["ONLINE", "ADVANCE_ONLINE"].includes(payment.paymentMethod)
              && advanceDue > 0
              && payment.status !== "REFUNDED"
              && payment.order?.status !== "CANCELLED";
            const canPayRemaining = onlineEnabled
              && payment.paymentMethod === "ADVANCE_ONLINE"
              && Number(payment.amountPaid) >= Number(payment.advanceAmount)
              && Number(payment.remainingAmount) > 0
              && payment.status !== "REFUNDED"
              && payment.order?.status !== "CANCELLED";

            return (
              <div className="buyer-payment-item" key={payment.id}>
                <PaymentSummary payment={payment} />
                {canPayAdvance && (
                  <button
                    className="payment-primary-button"
                    type="button"
                    disabled={busyPaymentId === payment.id}
                    onClick={() => startCheckout(payment)}
                  >
                    {busyPaymentId === payment.id
                      ? "Opening secure checkout…"
                      : payment.paymentMethod === "ADVANCE_ONLINE"
                        ? "Pay wholesale advance"
                        : payment.amountPaid > 0
                          ? "Pay remaining balance"
                          : payment.status === "PROCESSING"
                            ? "Continue secure checkout"
                            : "Pay online"}
                  </button>
                )}
                {canPayRemaining && (
                  <button
                    className="payment-primary-button"
                    type="button"
                    disabled={busyPaymentId === payment.id}
                    onClick={() => startCheckout(payment, true)}
                  >
                    {busyPaymentId === payment.id ? "Opening secure checkout…" : "Pay remaining balance online"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default BuyerPaymentsPage;
