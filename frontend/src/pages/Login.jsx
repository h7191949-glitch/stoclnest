
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { dashboardPath } from "../context/authSession";
import { useAuth } from "../context/useAuth";
import "../components/common/AuthForm.css";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: "",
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
      const user = await signIn(form);
      navigate(location.state?.from || dashboardPath(user.role), { replace: true });
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Welcome Back</h1>
        <p>Login to your StockNest account</p>

        {message && <p className="auth-message" role="alert">{message}</p>}

        <label htmlFor="login-email">Email Address</label>
        <input
          id="login-email"
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          required
        />

        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>

        <p>Don't have an account? <Link to="/signup">Create Account</Link></p>
        <Link to="/">Back to Home</Link>
      </form>
    </div>
  );
}

export default Login;
