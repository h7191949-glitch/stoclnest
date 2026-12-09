import { useState } from "react";
import API from "../../api/axios";
import "./OrderComplaintForm.css";

function OrderComplaintForm({ orderId, onClose }) {
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await API.post(`/orders/${orderId}/complaints`, { subject, description });
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not submit your report.");
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <div className="buyer-complaint-success" role="status">
        <span>Your report was submitted for review.</span>
        <button type="button" onClick={onClose}>Close</button>
      </div>
    );
  }

  return (
    <form className="buyer-complaint-form" onSubmit={submit}>
      <label>
        Issue
        <input value={subject} onChange={(event) => setSubject(event.target.value)} required maxLength={120} />
      </label>
      <label>
        Details
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} required rows={2} maxLength={1500} />
      </label>
      {error && <p role="alert">{error}</p>}
      <div>
        <button type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit report"}</button>
        <button type="button" onClick={onClose} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

export default OrderComplaintForm;
