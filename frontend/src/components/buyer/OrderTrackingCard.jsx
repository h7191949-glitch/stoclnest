import "./OrderTrackingCard.css";

const stages = ["PLACED", "CONFIRMED", "PICKED_UP", "IN_TRANSIT", "DELIVERED"];

function isStageComplete(order, stage) {
  if (order.status === "CANCELLED") return false;
  const deliveryStatus = order.delivery?.status;
  if (stage === "PLACED") return true;
  if (stage === "CONFIRMED") return ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"].includes(order.status);
  if (stage === "PICKED_UP") {
    return ["PICKED_UP", "IN_TRANSIT", "DELIVERED"].includes(deliveryStatus)
      || ["SHIPPED", "DELIVERED"].includes(order.status);
  }
  if (stage === "IN_TRANSIT") {
    return ["IN_TRANSIT", "DELIVERED"].includes(deliveryStatus)
      || ["SHIPPED", "DELIVERED"].includes(order.status);
  }
  return deliveryStatus === "DELIVERED" || order.status === "DELIVERED";
}

function OrderTrackingCard({ order }) {
  return (
    <article className="buyer-tracking-card">
      <div className="buyer-tracking-card-heading">
        <strong>Order #{order.id.slice(0, 8).toUpperCase()}</strong>
        <span>{order.status}</span>
      </div>
      {order.status === "CANCELLED" ? (
        <p className="buyer-tracking-cancelled">This order was cancelled.</p>
      ) : (
        <ol className="buyer-tracking-stages">
          {stages.map((stage) => (
            <li className={isStageComplete(order, stage) ? "stage-complete" : ""} key={stage}>
              <span aria-hidden="true" />
              {stage.replace("_", " ")}
            </li>
          ))}
        </ol>
      )}
      <p className="buyer-tracking-updated">Placed {new Date(order.createdAt).toLocaleDateString()}</p>
    </article>
  );
}

export default OrderTrackingCard;
