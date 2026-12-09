import DashboardLayout from "./DashboardLayout";
import { sellerNavigation } from "./dashboardNavigation";

function SellerLayout() {
  return <DashboardLayout role="Seller" dashboardPath="/seller/dashboard" navigation={sellerNavigation} />;
}

export default SellerLayout;
