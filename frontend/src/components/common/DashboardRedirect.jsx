import { Navigate } from "react-router-dom";
import { dashboardPath } from "../../context/authSession";
import { useAuth } from "../../context/useAuth";

function DashboardRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-state" role="status">Checking your session…</div>;
  return <Navigate to={user ? dashboardPath(user.role) : "/login"} replace />;
}

export default DashboardRedirect;
