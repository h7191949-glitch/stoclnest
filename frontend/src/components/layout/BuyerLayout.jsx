import DashboardLayout from "./DashboardLayout";
import { buyerNavigation } from "./dashboardNavigation";

function BuyerLayout() {
  return <DashboardLayout role="Buyer" dashboardPath="/buyer/dashboard" navigation={buyerNavigation} />;
}

export default BuyerLayout;
