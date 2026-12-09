import { Link } from "react-router-dom";
import DeliveryStatusActions from "./DeliveryStatusActions";
import "./DeliveryTable.css";

function DeliveryTable({ deliveries, onUpdated, showActions = false, emptyMessage }) {
  if (deliveries.length === 0) return <p className="route-page-empty">{emptyMessage}</p>;

  return (
    <div className="delivery-table-wrap">
      <table className="delivery-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Pickup</th>
            <th>Buyer / delivery address</th>
            <th>Status</th>
            {showActions && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {deliveries.map((delivery) => {
            const order = delivery.order || {};
            const firstItem = order.items?.[0];
            return (
              <tr key={delivery.id}>
                <td>
                  <Link className="delivery-order-link" to={`/delivery/assigned-orders?order=${encodeURIComponent(order.id || "")}`}>
                    #{order.id?.slice(0, 8).toUpperCase()}
                  </Link>
                  <small>{delivery.trackingNo || "Tracking pending"}</small>
                </td>
                <td>{firstItem?.product?.seller?.pickupAddress || "Pickup address not provided"}</td>
                <td>
                  <strong>{order.buyer?.name || "Buyer"}</strong>
                  <small>{order.deliveryAddress || "Seller pickup"}</small>
                </td>
                <td>
                  <span className={`delivery-state delivery-${delivery.status.toLowerCase()}`}>
                    {delivery.status.replace("_", " ")}
                  </span>
                </td>
                {showActions && (
                  <td><DeliveryStatusActions delivery={delivery} onUpdated={onUpdated} /></td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default DeliveryTable;
