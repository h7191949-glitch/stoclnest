import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle, ArrowLeft, BarChart3, Boxes, CheckCircle2, ChevronRight,
  ClipboardList, Home, LogOut, Menu, PackagePlus, Search, Settings,
  ShieldCheck, ShoppingBag, Truck, UserRound, Users, X,
} from "lucide-react";
import { useAuth } from "../../context/useAuth";
import "./DashboardLayout.css";

const icons = {
  home: Home,
  shop: Search,
  cart: ShoppingBag,
  orders: ClipboardList,
  tracking: Truck,
  products: Boxes,
  add: PackagePlus,
  analytics: BarChart3,
  users: Users,
  verify: ShieldCheck,
  complaints: AlertTriangle,
  settings: Settings,
  delivery: Truck,
  profile: UserRound,
  inventory: Boxes,
  status: CheckCircle2,
  history: ClipboardList,
};

function DashboardLayout({ role, dashboardPath, navigation }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarState, setSidebarState] = useState({ path: "", open: false });
  const sidebarOpen = sidebarState.path === location.pathname && sidebarState.open;
  const currentPage = navigation.find((item) => item.to === location.pathname) || navigation[0];
  const closeSidebar = () => setSidebarState({ path: location.pathname, open: false });

  function logout() {
    signOut();
    navigate("/login", { replace: true });
  }

  useEffect(() => {
    document.title = `${currentPage.label} | StockNest`;
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [currentPage.label, location.pathname]);

  return (
    <div className="dashboard-shell">
      <aside className={`dashboard-sidebar${sidebarOpen ? " sidebar-open" : ""}`}>
        <Link to="/" className="dashboard-brand">
          <span className="dashboard-brand-mark">✦</span>
          <span>StockNest</span>
        </Link>
        <p className="sidebar-role">{role} PANEL</p>
        <nav className="dashboard-nav" aria-label={`${role} dashboard`}>
          {navigation.map((item) => {
            const Icon = icons[item.icon] || ChevronRight;
            return (
              <NavLink
                className={({ isActive }) => `dashboard-nav-link${isActive ? " dashboard-nav-active" : ""}`}
                end
                key={`${item.label}-${item.to}`}
                to={item.to}
                onClick={closeSidebar}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.badge > 0 && <span className="dashboard-nav-badge">{item.badge}</span>}
              </NavLink>
            );
          })}
        </nav>
        <button className="dashboard-logout" onClick={logout}>
          <LogOut size={16} /> Log out
        </button>
      </aside>

      {sidebarOpen && <button className="dashboard-backdrop" aria-label="Close navigation" onClick={closeSidebar} />}
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <button className="dashboard-menu-toggle" aria-label="Open dashboard menu" aria-expanded={sidebarOpen} onClick={() => setSidebarState({ path: location.pathname, open: !sidebarOpen })}>
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="dashboard-topbar-copy">
            <p>{currentPage.label}</p>
            <span>StockNest · Karachi</span>
          </div>
          <div className="dashboard-user">
            <span className="dashboard-avatar">{user?.name?.slice(0, 1).toUpperCase() || "U"}</span>
            <span><strong>{user?.name || "User"}</strong><small>{user?.role?.replace("_", " ")}</small></span>
          </div>
        </header>
        <div className="dashboard-content">
          <div className="dashboard-page-heading">
            <div>
              <nav className="dashboard-breadcrumbs" aria-label="Breadcrumb">
                <Link to={dashboardPath} onClick={closeSidebar}>
                  {location.pathname === dashboardPath ? `${role} workspace` : `${role} dashboard`}
                </Link>
                <ChevronRight size={14} aria-hidden="true" />
                <span aria-current="page">{currentPage.label}</span>
              </nav>
              {location.pathname !== dashboardPath && (
                <Link className="dashboard-back-link" to={dashboardPath} onClick={closeSidebar}>
                  <ArrowLeft size={14} /> Back to dashboard
                </Link>
              )}
              <h1>{currentPage.label}</h1>
              <p>{currentPage.description}</p>
            </div>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default DashboardLayout;
