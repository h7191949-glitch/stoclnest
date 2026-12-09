
import { Link } from "react-router-dom";
import { ArrowRight, Leaf, ShoppingCart, Store } from "lucide-react";
import "./HeroSection.css";

function HeroSection() {
  return (
    <section className="hero-section">
      <div className="hero-content">
        <span className="hero-label"><Leaf size={15} /> Near-Expiry B2B &amp; B2C Marketplace</span>
        <h1>Save Stock.<br /><span>Reduce</span> Waste.<br />Grow Business.</h1>
        <p>
          Buy near-expiry and surplus products at unbeatable prices
          or sell your excess stock easily on StockNest.
        </p>

        <div className="hero-buttons">
          <Link to="/shop" className="primary-btn">
            <ShoppingCart size={17} /> Start Shopping <ArrowRight size={15} />
          </Link>
          <Link to="/signup" className="secondary-btn"><Store size={17} /> Start Selling</Link>
        </div>
      </div>

      <div className="hero-visual">
        <div className="hero-discount">Up to<br /><strong>70%<br />OFF</strong></div>
      </div>
    </section>
  );
}

export default HeroSection;
