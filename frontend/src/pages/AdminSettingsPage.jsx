import AccountSettingsPanel from "../components/dashboard/AccountSettingsPanel";
import ProfileForm from "../components/common/ProfileForm";
import "./AdminSettingsPage.css";

function AdminSettingsPage() {
  return (
    <section className="admin-settings-page">
      <AccountSettingsPanel profilePath="/admin/settings" showProfile={false} />
      <ProfileForm />
    </section>
  );
}

export default AdminSettingsPage;
