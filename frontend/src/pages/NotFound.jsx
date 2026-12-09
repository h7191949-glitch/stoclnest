import { Link } from "react-router-dom";
import "./NotFound.css";

function NotFound() {
  return (
    <main className="not-found-page">
      <p>404</p>
      <h1>Page not found</h1>
      <Link to="/">Return to StockNest</Link>
    </main>
  );
}

export default NotFound;
