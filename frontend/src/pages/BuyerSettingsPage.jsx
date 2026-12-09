import AccountSettingsPanel from "../components/dashboard/AccountSettingsPanel";
import "./BuyerSettingsPage.css";

function BuyerSettingsPage() {
  return (
    <section className="buyer-settings-page">
      <AccountSettingsPanel profilePath="/buyer/profile" />
    </section>
  );
}

export default BuyerSettingsPage;
