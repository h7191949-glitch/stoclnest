import { useEffect, useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import PasswordInput from "../components/auth/PasswordInput";
import { dashboardPath } from "../context/authSession";
import { useAuth } from "../context/useAuth";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = "Sign in | StockNest";
  }, []);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const user = await signIn(form);
      navigate(location.state?.from || dashboardPath(user.role), { replace: true });
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || "We couldn't sign you in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      mode="login"
      title="Welcome back"
      description="Sign in to pick up where you left off."
    >
      <form className="auth-fields" onSubmit={handleSubmit}>
        {message && <p className="auth-error" role="alert">{message}</p>}
        <div className="auth-field">
          <label htmlFor="login-email">Email address</label>
          <div className="auth-input-wrap">
            <Mail className="auth-input-icon" size={17} aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </div>
        </div>
        <PasswordInput
          id="login-password"
          name="password"
          value={form.password}
          onChange={handleChange}
        />
        <div className="auth-form-options">
          <span>Your account is protected with secure sign-in.</span>
          <span>New here? Create an account below.</span>
        </div>
        <button className="auth-submit" type="submit" disabled={loading}>
          <span>{loading ? "Signing you in…" : "Sign in to StockNest"}</span>
          {!loading && <ArrowRight size={17} />}
        </button>
      </form>
    </AuthLayout>
  );
}

export default Login;
