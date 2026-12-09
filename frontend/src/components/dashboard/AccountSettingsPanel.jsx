import { Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import "./DashboardPagePrimitives.css";

function AccountSettingsPanel({ profilePath, showProfile = true }) {
  const { user } = useAuth();

  return (
    <section className="route-panel account-settings-panel">
      <div className="route-panel-heading">
        <h2>Account &amp; security</h2>
      </div>
      <div className="account-setting-row">
        <strong>Sign-in email</strong>
        <span>{user?.email || "Unavailable"}</span>
      </div>
      <div className="account-setting-row">
        <strong>Account role</strong>
        <span>{user?.role?.replace("_", " ") || "Unavailable"}</span>
      </div>
      <div className="account-setting-row">
        <strong>Account status</strong>
        <span>{user?.isActive === false ? "Inactive" : "Active"}</span>
      </div>
      {showProfile && (
        <div className="account-setting-row">
          <strong>Profile details</strong>
          <span><Link className="route-inline-link" to={profilePath}>Edit profile details</Link></span>
        </div>
      )}
      <p className="route-page-state">Your password is never shown in StockNest. Use the dashboard’s Log out option to end this session.</p>
    </section>
  );
}

export default AccountSettingsPanel;
