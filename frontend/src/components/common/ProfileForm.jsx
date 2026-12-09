import { useState } from "react";
import { useAuth } from "../../context/useAuth";
import "./ProfileForm.css";

function ProfileForm() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    address: user?.address || "",
    pickupAddress: user?.pickupAddress || "",
    wholesaleAdvancePercent: String(user?.wholesaleAdvancePercent ?? 0),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const profile = { ...form };
      if (user?.role !== "SELLER") delete profile.pickupAddress;
      if (user?.role === "SELLER") profile.wholesaleAdvancePercent = Number(profile.wholesaleAdvancePercent);
      else delete profile.wholesaleAdvancePercent;
      await updateProfile(profile);
      setNotice("Profile updated.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="profile-form" onSubmit={submit}>
      <h2>Profile & Settings</h2>
      <div className="profile-form-fields">
        <label>Full name<input name="name" value={form.name} onChange={change} required maxLength={100} /></label>
        <label>Phone<input name="phone" type="tel" value={form.phone} onChange={change} maxLength={30} /></label>
        <label>Address<textarea name="address" value={form.address} onChange={change} rows="2" maxLength={300} /></label>
        {user?.role === "SELLER" && (
          <>
            <label>Pickup address<textarea name="pickupAddress" value={form.pickupAddress} onChange={change} rows="2" maxLength={300} /></label>
            <label>
              Wholesale advance policy (%)
              <input
                name="wholesaleAdvancePercent"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.wholesaleAdvancePercent}
                onChange={change}
                required
              />
              <small>Set 0 if you do not require an online advance. Applied to wholesale-priced orders.</small>
            </label>
          </>
        )}
        <label>Email<input value={user?.email || ""} readOnly /></label>
      </div>
      {error && <p className="profile-form-error" role="alert">{error}</p>}
      {notice && <p className="profile-form-notice" role="status">{notice}</p>}
      <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>
    </form>
  );
}

export default ProfileForm;
