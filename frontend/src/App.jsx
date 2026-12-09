
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import ProductDetailsPage from "./pages/ProductDetailsPage";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import BuyerDashboard from "./pages/BuyerDashboard";
import SellerDashboard from "./pages/SellerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import DeliveryDashboard from "./pages/DeliveryDashboard";
import BuyerProductsPage from "./pages/BuyerProductsPage";
import BuyerCartPage from "./pages/BuyerCartPage";
import BuyerOrdersPage from "./pages/BuyerOrdersPage";
import BuyerTrackOrderPage from "./pages/BuyerTrackOrderPage";
import BuyerProfilePage from "./pages/BuyerProfilePage";
import BuyerSettingsPage from "./pages/BuyerSettingsPage";
import BuyerPaymentsPage from "./pages/BuyerPaymentsPage";
import SellerAddProductPage from "./pages/SellerAddProductPage";
import SellerProductsPage from "./pages/SellerProductsPage";
import SellerInventoryPage from "./pages/SellerInventoryPage";
import SellerOrdersPage from "./pages/SellerOrdersPage";
import SellerAnalyticsPage from "./pages/SellerAnalyticsPage";
import SellerProfilePage from "./pages/SellerProfilePage";
import SellerSettingsPage from "./pages/SellerSettingsPage";
import SellerPaymentsPage from "./pages/SellerPaymentsPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import AdminSellersPage from "./pages/AdminSellersPage";
import AdminSellerVerificationPage from "./pages/AdminSellerVerificationPage";
import AdminProductsPage from "./pages/AdminProductsPage";
import AdminProductApprovalsPage from "./pages/AdminProductApprovalsPage";
import AdminOrdersPage from "./pages/AdminOrdersPage";
import AdminComplaintsPage from "./pages/AdminComplaintsPage";
import AdminAnalyticsPage from "./pages/AdminAnalyticsPage";
import AdminDeliveryManagementPage from "./pages/AdminDeliveryManagementPage";
import AdminSettingsPage from "./pages/AdminSettingsPage";
import AdminPaymentsPage from "./pages/AdminPaymentsPage";
import DeliveryMyDeliveriesPage from "./pages/DeliveryMyDeliveriesPage";
import DeliveryAvailableOrdersPage from "./pages/DeliveryAvailableOrdersPage";
import DeliveryAssignedOrdersPage from "./pages/DeliveryAssignedOrdersPage";
import DeliveryUpdateStatusPage from "./pages/DeliveryUpdateStatusPage";
import DeliveryHistoryPage from "./pages/DeliveryHistoryPage";
import DeliveryProfilePage from "./pages/DeliveryProfilePage";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/common/ProtectedRoute";
import DashboardRedirect from "./components/common/DashboardRedirect";
import BuyerLayout from "./components/layout/BuyerLayout";
import SellerLayout from "./components/layout/SellerLayout";
import AdminLayout from "./components/layout/AdminLayout";
import DeliveryLayout from "./components/layout/DeliveryLayout";
import AuthProvider from "./context/AuthContext";
import CartProvider from "./context/CartContext";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/products/:id" element={<ProductDetailsPage />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={
              <ProtectedRoute allowedRoles={["BUYER"]}><Checkout /></ProtectedRoute>
            } />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/dashboard" element={<DashboardRedirect />} />
            <Route path="/buyer" element={<ProtectedRoute allowedRoles={["BUYER"]}><BuyerLayout /></ProtectedRoute>}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<BuyerDashboard />} />
              <Route path="products" element={<BuyerProductsPage />} />
              <Route path="cart" element={<BuyerCartPage />} />
              <Route path="orders" element={<BuyerOrdersPage />} />
              <Route path="track-order" element={<BuyerTrackOrderPage />} />
              <Route path="profile" element={<BuyerProfilePage />} />
              <Route path="settings" element={<BuyerSettingsPage />} />
              <Route path="payments" element={<BuyerPaymentsPage />} />
            </Route>
            <Route path="/seller" element={<ProtectedRoute allowedRoles={["SELLER"]}><SellerLayout /></ProtectedRoute>}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<SellerDashboard />} />
              <Route path="add-product" element={<SellerAddProductPage />} />
              <Route path="products" element={<SellerProductsPage />} />
              <Route path="inventory" element={<SellerInventoryPage />} />
              <Route path="orders" element={<SellerOrdersPage />} />
              <Route path="analytics" element={<SellerAnalyticsPage />} />
              <Route path="profile" element={<SellerProfilePage />} />
              <Route path="settings" element={<SellerSettingsPage />} />
              <Route path="payments" element={<SellerPaymentsPage />} />
            </Route>
            <Route path="/admin" element={<ProtectedRoute allowedRoles={["ADMIN"]}><AdminLayout /></ProtectedRoute>}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="sellers" element={<AdminSellersPage />} />
              <Route path="seller-verification" element={<AdminSellerVerificationPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="product-approvals" element={<AdminProductApprovalsPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="complaints" element={<AdminComplaintsPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="delivery-management" element={<AdminDeliveryManagementPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
            </Route>
            <Route path="/delivery" element={<ProtectedRoute allowedRoles={["DELIVERY_PARTNER"]}><DeliveryLayout /></ProtectedRoute>}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<DeliveryDashboard />} />
              <Route path="available-orders" element={<DeliveryAvailableOrdersPage />} />
              <Route path="my-deliveries" element={<DeliveryMyDeliveriesPage />} />
              <Route path="assigned-orders" element={<DeliveryAssignedOrdersPage />} />
              <Route path="update-status" element={<DeliveryUpdateStatusPage />} />
              <Route path="history" element={<DeliveryHistoryPage />} />
              <Route path="profile" element={<DeliveryProfilePage />} />
            </Route>
            <Route path="/dashboard/buyer" element={<ProtectedRoute allowedRoles={["BUYER"]}><Navigate to="/buyer/dashboard" replace /></ProtectedRoute>} />
            <Route path="/dashboard/seller" element={<ProtectedRoute allowedRoles={["SELLER"]}><Navigate to="/seller/dashboard" replace /></ProtectedRoute>} />
            <Route path="/dashboard/admin" element={<ProtectedRoute allowedRoles={["ADMIN"]}><Navigate to="/admin/dashboard" replace /></ProtectedRoute>} />
            <Route path="/dashboard/delivery" element={<ProtectedRoute allowedRoles={["DELIVERY_PARTNER"]}><Navigate to="/delivery/dashboard" replace /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
