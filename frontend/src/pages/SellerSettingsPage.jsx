import AccountSettingsPanel from "../components/dashboard/AccountSettingsPanel";
import "./SellerSettingsPage.css";

function SellerSettingsPage() {
  return (
    <section className="seller-settings-page">
      <AccountSettingsPanel profilePath="/seller/profile" />
    </section>
  );
}

export default SellerSettingsPage;
