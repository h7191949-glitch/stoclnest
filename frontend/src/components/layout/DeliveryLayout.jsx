import DashboardLayout from "./DashboardLayout";
import { deliveryNavigation } from "./dashboardNavigation";

function DeliveryLayout() {
  return <DashboardLayout role="Delivery Partner" dashboardPath="/delivery/dashboard" navigation={deliveryNavigation} />;
}

export default DeliveryLayout;
