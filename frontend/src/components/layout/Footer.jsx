
import { Link } from "react-router-dom";
import { Leaf, Mail, MapPin, Phone } from "lucide-react";
import "./Footer.css";

function Footer() {
  return (
    <footer className="footer" id="about">
      <div className="footer-grid">
        <div>
          <Link to="/" className="brand footer-brand">
            <Leaf size={24} /> Stock<span className="brand-highlight">Nest</span>
          </Link>
          <p>Rescue surplus stock, reduce waste, and make quality products affordable.</p>
        </div>

        <div>
          <h3>Quick Links</h3>
          <Link to="/">Home</Link>
          <a href="/#categories">Categories</a>
          <a href="/#deals">Hot Deals</a>
          <Link to="/signup">Become a Seller</Link>
        </div>

        <div id="contact">
          <h3>Contact Us</h3>
          <p><Mail size={15} /> support@stocknest.pk</p>
          <p><Phone size={15} /> Karachi, Pakistan</p>
          <p><MapPin size={15} /> Serving Karachi</p>
        </div>
      </div>
      <div className="footer-bottom">
        © {new Date().getFullYear()} StockNest. All rights reserved.
      </div>
    </footer>
  );
}

export default Footer;
