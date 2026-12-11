import { ArrowLeft, ArrowRight, Leaf, ShieldCheck } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import "../common/AuthForm.css";
import "./AuthLayout.css";

function AuthLayout({ mode, title, description, children }) {
  const isSignup = mode === "signup";
  const location = useLocation();
  const navigate = useNavigate();
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  function transitionToAuthPage(event) {
    if (event.defaultPrevented || event.button !== 0
      || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    if (transitioning) return;

    const nextPath = isSignup ? "/login" : "/signup";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      navigate(nextPath);
      return;
    }
    setTransitioning(true);
    window.setTimeout(() => navigate(nextPath), 450);
  }

  return (
    <main className={`auth-page auth-mode-${mode}${transitioning ? " auth-transitioning" : ""}`}>
      <section className="auth-frame" aria-label="StockNest account">
        <aside className="auth-showcase">
          <Link className="auth-brand" to="/" aria-label="StockNest home">
            <span className="auth-brand-icon"><Leaf size={19} strokeWidth={2.5} /></span>
            <span>stock<span>nest</span></span>
          </Link>

          <div className="auth-showcase-copy">
            <span className="auth-eyebrow">A better way to shop and sell</span>
            <h2>Good food.<br />Less waste.<br /><span>More good.</span></h2>
            <p>Join a community making quality surplus food easier to find, share, and deliver.</p>
            <div className="auth-benefits" aria-label="StockNest benefits">
              <span><i aria-hidden="true">01</i> Discover local deals</span>
              <span><i aria-hidden="true">02</i> Support local sellers</span>
              <span><i aria-hidden="true">03</i> Waste less together</span>
            </div>
          </div>

          <div className="auth-showcase-footer">
            <ShieldCheck size={17} />
            <span>Thoughtful shopping starts here.</span>
          </div>
          <span className="auth-decoration auth-decoration-one" aria-hidden="true" />
          <span className="auth-decoration auth-decoration-two" aria-hidden="true" />
        </aside>

        <section className="auth-form-side">
          <Link className="auth-mobile-brand" to="/" aria-label="StockNest home">
            <span className="auth-brand-icon"><Leaf size={19} strokeWidth={2.5} /></span>
            <span>stock<span>nest</span></span>
          </Link>
          <div className="auth-form-wrap">
            <Link className="auth-back-home" to="/">
              <ArrowLeft size={15} /> Back to home
            </Link>
            <span className="auth-form-eyebrow">{isSignup ? "GET STARTED" : "WELCOME BACK"}</span>
            <h1>{title}</h1>
            <p className="auth-form-description">{description}</p>
            {children}
            <div className="auth-switch">
              <span>{isSignup ? "Already have an account?" : "New to StockNest?"}</span>
              <Link
                to={isSignup ? "/login" : "/signup"}
                onClick={transitionToAuthPage}
                aria-disabled={transitioning}
              >
                {isSignup ? "Sign in" : "Create an account"} <ArrowRight size={15} />
              </Link>
            </div>
          </div>
          <p className="auth-legal-note">By continuing, you agree to use StockNest responsibly.</p>
        </section>
      </section>
    </main>
  );
}

export default AuthLayout;
