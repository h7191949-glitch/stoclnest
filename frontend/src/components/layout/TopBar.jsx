
import { Headset, Leaf, MapPin, ChevronDown, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import "./TopBar.css";

function TopBar() {
  const { user } = useAuth();

  return (
    <div className="top-bar">
      <div className="top-bar-inner">
        <span className="top-location"><MapPin size={14} /> Karachi, Pakistan <ChevronDown size={12} /></span>
        <span className="top-message"><Leaf size={14} /> Free Delivery on Orders Above Rs. 2,500</span>
        <span className="top-help"><Headset size={14} /> Need Help?</span>
        <Link className="top-account" to={user ? "/dashboard" : "/login"}>
          <UserRound size={14} /> {user ? `Welcome, ${user.name}` : "Welcome, Guest"} <ChevronDown size={12} />
        </Link>
      </div>
    </div>
  );
}

export default TopBar;
