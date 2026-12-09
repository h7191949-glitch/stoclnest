import "./PaymentSummary.css";

const money = (value) => Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });

function PaymentSummary({ payment, showBuyer = false, buyer }) {
  const transactions = payment.allocations.filter((allocation) => allocation.transaction);

  return (
    <article className="payment-summary-card">
      <header className="payment-summary-heading">
        <div>
          <strong>Order #{payment.order?.id?.slice(0, 8).toUpperCase() || payment.orderId?.slice(0, 8).toUpperCase()}</strong>
          <small>{new Date(payment.order?.createdAt || payment.createdAt).toLocaleDateString()}</small>
        </div>
        <span className={`payment-status payment-status-${payment.status.toLowerCase()}`}>
          {payment.status.replace("_", " ")}
        </span>
      </header>
      {showBuyer && buyer && (
        <p className="payment-summary-buyer">{buyer.name} · {buyer.email}</p>
      )}
      <div className="payment-summary-values">
        <div><span>Order total</span><strong>Rs. {money(payment.totalAmount)}</strong></div>
        {payment.advancePercentage > 0 && (
          <div><span>Required advance ({money(payment.advancePercentage)}%)</span><strong>Rs. {money(payment.advanceAmount)}</strong></div>
        )}
        <div><span>Paid online</span><strong>Rs. {money(payment.amountPaid)}</strong></div>
        <div><span>Remaining balance</span><strong>Rs. {money(payment.remainingAmount)}</strong></div>
        <div><span>Payment method</span><strong>{payment.paymentMethod.replace("_", " ")}</strong></div>
      </div>
      {transactions.length > 0 && (
        <div className="payment-history">
          <h3>Payment history</h3>
          {transactions.map((allocation) => {
            const transaction = allocation.transaction;
            return (
            <div className="payment-history-row" key={allocation.id}>
              <span>
                <strong>{transaction.providerReference || "Reference pending"}</strong>
                <small>{new Date(transaction.paidAt || transaction.refundedAt || transaction.createdAt).toLocaleString()}</small>
              </span>
              <span>Rs. {money(allocation.amount)}</span>
              <span className={`payment-status payment-status-${transaction.status.toLowerCase()}`}>
                {transaction.status.replace("_", " ")}
              </span>
            </div>
            );
          })}
        </div>
      )}
    </article>
  );
}

export default PaymentSummary;
