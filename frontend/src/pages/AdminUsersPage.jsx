import { useEffect, useState } from "react";
import API from "../api/axios";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./AdminUsersPage.css";

function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/admin/users", { signal: controller.signal })
      .then(({ data }) => setUsers(data.users || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load user accounts.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function toggleUser(user) {
    setBusyId(user.id);
    setError("");
    try {
      const { data } = await API.patch(`/admin/users/${user.id}/status`, { isActive: !user.isActive });
      setUsers((current) => current.map((entry) => entry.id === user.id ? data.user : entry));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update this account.");
    } finally {
      setBusyId("");
    }
  }

  if (loading) return <p className="route-page-state" role="status">Loading user accounts…</p>;
  if (error && users.length === 0) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="admin-users-page">
      {error && <p className="route-page-error" role="alert">{error}</p>}
      <div className="route-panel route-table-wrap">
        <table className="route-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td><td>{user.email}</td><td>{user.role.replace("_", " ")}</td>
                <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                <td><span className={`route-status route-status-${user.isActive ? "active" : "inactive"}`}>{user.isActive ? "Active" : "Inactive"}</span></td>
                <td><button className="route-action-button" disabled={busyId === user.id} onClick={() => toggleUser(user)}>{user.isActive ? "Deactivate" : "Activate"}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default AdminUsersPage;
