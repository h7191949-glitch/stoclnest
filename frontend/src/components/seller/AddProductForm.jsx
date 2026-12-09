import { useEffect, useState } from "react";
import API from "../../api/axios";
import "./AddProductForm.css";

const initialForm = {
  name: "",
  description: "",
  image: "",
  categoryId: "",
  originalPrice: "",
  price: "",
  wholesalePrice: "",
  quantity: "",
  minOrderQty: "1",
  expiryDate: "",
};

function AddProductForm({ onCreated }) {
  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/categories", { signal: controller.signal })
      .then(({ data }) => setCategories(data.categories || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load product categories.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingCategories(false);
      });
    return () => controller.abort();
  }, []);

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { data } = await API.post("/products/mine", {
        ...form,
        price: Number(form.price),
        originalPrice: Number(form.originalPrice),
        wholesalePrice: form.wholesalePrice ? Number(form.wholesalePrice) : undefined,
        quantity: Number(form.quantity),
        minOrderQty: Number(form.minOrderQty),
      });
      setForm(initialForm);
      setNotice(data.message || "Product submitted for approval.");
      onCreated();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not create this product.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="add-product-form" onSubmit={submit}>
      <h2>Add Product</h2>
      <div className="add-product-fields">
        <label>Product name<input name="name" value={form.name} onChange={change} required maxLength={120} /></label>
        <label>Category
          <select name="categoryId" value={form.categoryId} onChange={change} required disabled={loadingCategories}>
            <option value="">{loadingCategories ? "Loading…" : "Select category"}</option>
            {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label>Description<textarea name="description" value={form.description} onChange={change} rows="2" maxLength={1500} /></label>
        <label>Product image URL<input name="image" type="url" value={form.image} onChange={change} placeholder="https://…" /></label>
        <label>Original price (Rs.)<input name="originalPrice" type="number" min="0.01" step="0.01" value={form.originalPrice} onChange={change} required /></label>
        <label>Sale price (Rs.)<input name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={change} required /></label>
        <label>Wholesale price (Rs.)<input name="wholesalePrice" type="number" min="0.01" step="0.01" value={form.wholesalePrice} onChange={change} /></label>
        <label>Available quantity<input name="quantity" type="number" min="1" step="1" value={form.quantity} onChange={change} required /></label>
        <label>Minimum order quantity<input name="minOrderQty" type="number" min="1" step="1" value={form.minOrderQty} onChange={change} required /></label>
        <label>Expiry date<input name="expiryDate" type="date" min={new Date().toISOString().slice(0, 10)} value={form.expiryDate} onChange={change} required /></label>
      </div>
      {error && <p className="form-message form-error" role="alert">{error}</p>}
      {notice && <p className="form-message form-success" role="status">{notice}</p>}
      <button type="submit" disabled={saving || loadingCategories || categories.length === 0}>
        {saving ? "Submitting…" : "Submit product"}
      </button>
    </form>
  );
}

export default AddProductForm;
