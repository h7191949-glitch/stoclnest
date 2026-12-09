import DashboardLayout from "./DashboardLayout";
import { adminNavigation } from "./dashboardNavigation";

function AdminLayout() {
  return <DashboardLayout role="Admin" dashboardPath="/admin/dashboard" navigation={adminNavigation} />;
}

export default AdminLayout;
