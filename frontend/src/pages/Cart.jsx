import CartContent from "../components/cart/CartContent";
import Navbar from "../components/layout/Navbar";
import TopBar from "../components/layout/TopBar";
import Footer from "../components/layout/Footer";
import "./Cart.css";

function Cart() {
  return (
    <>
      <TopBar />
      <Navbar />
      <main className="cart-page">
        <h1>My Cart</h1>
        <CartContent />
      </main>
      <Footer />
    </>
  );
}

export default Cart;
