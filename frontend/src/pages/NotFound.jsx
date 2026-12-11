import { useEffect } from "react";
import { ArrowLeft, ArrowRight, Compass, Home, Leaf } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import "./NotFound.css";

function NotFound() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Page not found | StockNest";
  }, []);

  function goBack() {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate("/", { replace: true });
  }

  return (
    <main className="not-found-page">
      <header className="not-found-header">
        <Link className="not-found-brand" to="/" aria-label="StockNest home">
          <span><Leaf size={18} strokeWidth={2.5} /></span>
          stock<span>nest</span>
        </Link>
        <Link className="not-found-header-link" to="/">Go to homepage <ArrowRight size={15} /></Link>
      </header>

      <section className="not-found-content" aria-labelledby="not-found-title">
        <div className="not-found-illustration" role="img" aria-label="404, a compass helping you find your way home">
          <div className="not-found-orbit not-found-orbit-one" />
          <div className="not-found-orbit not-found-orbit-two" />
          <span className="not-found-number">4</span>
          <span className="not-found-zero"><Compass size={75} strokeWidth={1.25} /></span>
          <span className="not-found-number">4</span>
          <span className="not-found-leaf"><Leaf size={27} /></span>
        </div>
        <span className="not-found-eyebrow">Looks like a wrong turn</span>
        <h1 id="not-found-title">Looks Like You&apos;re Lost</h1>
        <p>Sorry, this page doesn&apos;t exist or may have moved. Let&apos;s help you find your way back.</p>
        <div className="not-found-actions">
          <Link className="not-found-home-button" to="/">
            <Home size={17} /> Back to Home
          </Link>
          <button className="not-found-back-button" type="button" onClick={goBack}>
            <ArrowLeft size={16} /> Go back
          </button>
        </div>
        <p className="not-found-help">Need a hand? <Link to="/shop">Browse the marketplace</Link></p>
      </section>

      <footer className="not-found-footer">
        <span>Good food, less waste.</span>
        <span>StockNest</span>
      </footer>
    </main>
  );
}

export default NotFound;
