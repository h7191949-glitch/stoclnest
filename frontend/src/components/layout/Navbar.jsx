
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ShoppingCart, Menu, X, Leaf, Search, UserRound, LogIn, UserPlus } from "lucide-react";
import { useAuth } from "../../context/useAuth";
import { useCart } from "../../context/useCart";
import "./Navbar.css";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const { user } = useAuth();
  const { itemCount } = useCart();

  function submitSearch(event) {
    event.preventDefault();
    navigate(`/shop${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ""}`);
    setMenuOpen(false);
  }

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-icon"><Leaf size={23} /></span>
          <span>Stock<span className="brand-highlight">Nest</span></span>
        </Link>

        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="mobile-menu-btn"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <div className={`nav-links ${menuOpen ? "active" : ""}`}>
          <NavLink to="/" end onClick={() => setMenuOpen(false)}>Home</NavLink>
          <Link to="/shop" onClick={() => setMenuOpen(false)}>Shop</Link>
          <a href="/#sell" onClick={() => setMenuOpen(false)}>Sell on StockNest</a>
          <a href="/#about" onClick={() => setMenuOpen(false)}>About</a>
          <a href="/#contact" onClick={() => setMenuOpen(false)}>Contact</a>
        </div>

        <div className="nav-actions">
          <form className="search-box" onSubmit={submitSearch}>
            <input
              aria-label="Search products"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products..."
              value={search}
            />
            <button type="submit" aria-label="Search"><Search size={17} /></button>
          </form>
          <Link to="/cart" className="cart-btn" aria-label={`Cart, ${itemCount} items`}>
            <ShoppingCart size={20} />
            {itemCount > 0 && <span className="cart-count">{itemCount}</span>}
          </Link>
          {user ? (
            <Link to="/dashboard" className="account-btn"><UserRound size={15} /> My Account</Link>
          ) : (
            <>
              <Link to="/login" className="account-btn"><LogIn size={15} /> Login</Link>
              <Link to="/signup" className="account-btn signup-account-btn"><UserPlus size={15} /> Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
