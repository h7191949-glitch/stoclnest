import CartContent from "../components/cart/CartContent";
import "./BuyerCartPage.css";

function BuyerCartPage() {
  return (
    <section className="buyer-cart-page">
      <CartContent browseHref="/buyer/products" />
    </section>
  );
}

export default BuyerCartPage;
