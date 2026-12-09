import ProductCatalog from "../components/marketplace/ProductCatalog";
import Navbar from "../components/layout/Navbar";
import TopBar from "../components/layout/TopBar";
import Footer from "../components/layout/Footer";
import "./Shop.css";

function Shop() {
  return (
    <>
      <TopBar />
      <Navbar />
      <main className="shop-page">
        <header className="shop-heading">
          <p>StockNest Marketplace</p>
          <h1>Browse Products</h1>
          <span>Find quality surplus and near-expiry stock at better prices.</span>
        </header>

        <ProductCatalog />
      </main>
      <Footer />
    </>
  );
}

export default Shop;
