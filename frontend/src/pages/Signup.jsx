
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { dashboardPath } from "../context/authSession";
import { useAuth } from "../context/useAuth";
import "../components/common/AuthForm.css";
import "./Signup.css";

function Signup() {
  const navigate = useNavigate();
  const { signUp } = useAuth();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "BUYER",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const user = await signUp(form);
      navigate(dashboardPath(user.role), { replace: true });
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Create Account</h1>
        <p>Join StockNest Marketplace</p>

        {message && <p className="auth-message" role="alert">{message}</p>}

        <label htmlFor="signup-name">Full Name</label>
        <input id="signup-name" name="name" value={form.name} onChange={handleChange} required />

        <label htmlFor="signup-email">Email Address</label>
        <input id="signup-email" type="email" name="email" value={form.email} onChange={handleChange} required />

        <label htmlFor="signup-password">Password</label>
        <input id="signup-password" type="password" name="password" value={form.password} onChange={handleChange} minLength={8} required />

        <label htmlFor="signup-role">Account Type</label>
        <select id="signup-role" name="role" value={form.role} onChange={handleChange}>
          <option value="BUYER">Buyer / Customer</option>
          <option value="SELLER">Seller / Business</option>
          <option value="DELIVERY_PARTNER">Delivery Partner</option>
        </select>

        <button type="submit" disabled={loading}>
          {loading ? "Creating Account..." : "Create Account"}
        </button>

        <p>Already have an account? <Link to="/login">Login</Link></p>
        <Link to="/">Back to Home</Link>
      </form>
    </div>
  );
}

export default Signup;
