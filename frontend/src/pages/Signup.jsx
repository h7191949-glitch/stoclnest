import { useEffect, useState } from "react";
import { ArrowRight, BriefcaseBusiness, Mail, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import PasswordInput from "../components/auth/PasswordInput";
import { dashboardPath } from "../context/authSession";
import { useAuth } from "../context/useAuth";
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

  useEffect(() => {
    document.title = "Create account | StockNest";
  }, []);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const user = await signUp(form);
      navigate(dashboardPath(user.role), { replace: true });
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || "We couldn't create your account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      mode="signup"
      title="Create your account"
      description="A few details and you’re ready to join the StockNest community."
    >
      <form className="auth-fields auth-signup-fields" onSubmit={handleSubmit}>
        {message && <p className="auth-error" role="alert">{message}</p>}
        <div className="auth-field">
          <label htmlFor="signup-name">Full name</label>
          <div className="auth-input-wrap">
            <UserRound className="auth-input-icon" size={17} aria-hidden="true" />
            <input
              id="signup-name"
              name="name"
              value={form.name}
              onChange={handleChange}
              autoComplete="name"
              placeholder="Your name"
              maxLength={100}
              required
            />
          </div>
        </div>
        <div className="auth-field">
          <label htmlFor="signup-email">Email address</label>
          <div className="auth-input-wrap">
            <Mail className="auth-input-icon" size={17} aria-hidden="true" />
            <input
              id="signup-email"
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
          id="signup-password"
          name="password"
          label="Create a password"
          value={form.password}
          onChange={handleChange}
          autoComplete="new-password"
          minLength={8}
        />
        <div className="auth-field">
          <label htmlFor="signup-role">I want to join as</label>
          <div className="auth-input-wrap auth-select-wrap">
            <BriefcaseBusiness className="auth-input-icon" size={17} aria-hidden="true" />
            <select id="signup-role" name="role" value={form.role} onChange={handleChange}>
              <option value="BUYER">Buyer / Customer</option>
              <option value="SELLER">Seller / Business</option>
              <option value="DELIVERY_PARTNER">Delivery Partner</option>
            </select>
          </div>
        </div>
        <button className="auth-submit" type="submit" disabled={loading}>
          <span>{loading ? "Creating your account…" : "Create account"}</span>
          {!loading && <ArrowRight size={17} />}
        </button>
      </form>
    </AuthLayout>
  );
}

export default Signup;
