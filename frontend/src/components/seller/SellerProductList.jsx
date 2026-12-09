import { useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import API from "../../api/axios";
import "./SellerProductList.css";

function SellerProductList({ products, onChange }) {
  const [editingId, setEditingId] = useState("");
  const [editForm, setEditForm] = useState({});
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  function startEdit(product) {
    setEditingId(product.id);
    setEditForm({
      name: product.name,
      price: String(product.price),
      quantity: String(product.quantity),
      expiryDate: new Date(product.expiryDate).toISOString().slice(0, 10),
    });
    setError("");
  }

  async function saveQuantity(productId) {
    setBusyId(productId);
    setError("");
    try {
      await API.patch(`/products/${productId}`, {
        ...editForm,
        price: Number(editForm.price),
        quantity: Number(editForm.quantity),
      });
      setEditingId("");
      onChange();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update stock.");
    } finally {
      setBusyId("");
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    setBusyId(product.id);
    setError("");
    try {
      await API.delete(`/products/${product.id}`);
      onChange();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not delete this product.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="seller-product-list">
      <div className="seller-section-heading">
        <h2>Your Products</h2>
        <span>{products.length} total</span>
      </div>
      {error && <p className="seller-inline-error" role="alert">{error}</p>}
      {products.length === 0 ? (
        <p className="seller-list-empty">You have not listed any products yet.</p>
      ) : (
        <div className="seller-products-table-wrap">
          <table className="seller-products-table">
            <thead>
              <tr><th>Product</th><th>Expiry</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    {editingId === product.id ? (
                      <input aria-label={`Name for ${product.name}`} value={editForm.name} onChange={(event) => setEditForm({ ...editForm, name: event.target.value })} />
                    ) : <><strong>{product.name}</strong><small>{product.category?.name}</small></>}
                  </td>
                  <td>
                    {editingId === product.id ? (
                      <input aria-label={`Expiry date for ${product.name}`} type="date" value={editForm.expiryDate} onChange={(event) => setEditForm({ ...editForm, expiryDate: event.target.value })} />
                    ) : new Date(product.expiryDate).toLocaleDateString()}
                  </td>
                  <td>
                    {editingId === product.id
                      ? <input aria-label={`Price for ${product.name}`} type="number" min="0.01" step="0.01" value={editForm.price} onChange={(event) => setEditForm({ ...editForm, price: event.target.value })} />
                      : `Rs. ${product.price}`}
                  </td>
                  <td>
                    {editingId === product.id ? (
                      <input aria-label={`Quantity for ${product.name}`} type="number" min="0" value={editForm.quantity} onChange={(event) => setEditForm({ ...editForm, quantity: event.target.value })} />
                    ) : product.quantity}
                  </td>
                  <td><span className={`seller-product-status seller-status-${product.status?.toLowerCase()}`}>{product.status}</span></td>
                  <td>
                    <div className="seller-row-actions">
                      {editingId === product.id ? (
                        <>
                          <button aria-label="Save product changes" disabled={busyId === product.id || !editForm.name || !editForm.price || !editForm.quantity || !editForm.expiryDate} onClick={() => saveQuantity(product.id)}><Check size={14} /></button>
                          <button aria-label="Cancel edit" onClick={() => setEditingId("")}><X size={14} /></button>
                        </>
                      ) : (
                        <button aria-label={`Edit ${product.name} stock`} onClick={() => startEdit(product)}><Pencil size={14} /></button>
                      )}
                      <button aria-label={`Delete ${product.name}`} disabled={busyId === product.id} onClick={() => deleteProduct(product)}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default SellerProductList;
