import { useNavigate } from "react-router-dom";
import AddProductForm from "../components/seller/AddProductForm";
import "./SellerAddProductPage.css";

function SellerAddProductPage() {
  const navigate = useNavigate();

  return (
    <section className="seller-add-product-page">
      <AddProductForm onCreated={() => navigate("/seller/products")} />
    </section>
  );
}

export default SellerAddProductPage;
