
import { Link } from "react-router-dom";
import { ArrowRight, Store } from "lucide-react";
import "./SellerBanner.css";

function SellerBanner() {
  return (
    <section className="seller-banner" id="sell">
      <div className="seller-banner-icon"><Store size={38} /></div>
      <div>
        <span>FOR WHOLESALERS & RETAILERS</span>
        <h2>Have Surplus Stock?</h2>
        <p>Turn extra inventory into an opportunity. List your products on StockNest.</p>
      </div>
      <Link to="/signup" className="seller-banner-btn">
        Become a Seller <ArrowRight size={18} />
      </Link>
    </section>
  );
}

export default SellerBanner;
