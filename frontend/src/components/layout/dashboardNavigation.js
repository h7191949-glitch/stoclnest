export const buyerNavigation = [
  { label: "Dashboard", to: "/buyer/dashboard", icon: "home", description: "Your StockNest overview." },
  { label: "Browse Products", to: "/buyer/products", icon: "shop", description: "Browse available near-expiry deals." },
  { label: "My Cart", to: "/buyer/cart", icon: "cart", description: "Review items before checkout." },
  { label: "My Orders", to: "/buyer/orders", icon: "orders", description: "View your order history." },
  { label: "Payments", to: "/buyer/payments", icon: "orders", description: "View balances and payment history." },
  { label: "Track Order", to: "/buyer/track-order", icon: "tracking", description: "Follow each order's progress." },
  { label: "Profile", to: "/buyer/profile", icon: "profile", description: "Manage your contact details." },
  { label: "Settings", to: "/buyer/settings", icon: "settings", description: "Review your account settings." },
];

export const sellerNavigation = [
  { label: "Dashboard", to: "/seller/dashboard", icon: "home", description: "Your StockNest overview." },
  { label: "Add Product", to: "/seller/add-product", icon: "add", description: "List surplus stock for review." },
  { label: "My Products", to: "/seller/products", icon: "products", description: "Manage your product listings." },
  { label: "Inventory", to: "/seller/inventory", icon: "inventory", description: "Review stock and expiry dates." },
  { label: "Orders", to: "/seller/orders", icon: "orders", description: "Review and prepare buyer orders." },
  { label: "Payments", to: "/seller/payments", icon: "orders", description: "Review advances and outstanding balances." },
  { label: "Analytics", to: "/seller/analytics", icon: "analytics", description: "Review sales and order performance." },
  { label: "Profile", to: "/seller/profile", icon: "profile", description: "Manage your seller details." },
  { label: "Settings", to: "/seller/settings", icon: "settings", description: "Review your account settings." },
];

export const adminNavigation = [
  { label: "Dashboard", to: "/admin/dashboard", icon: "home", description: "Marketplace activity at a glance." },
  { label: "Users", to: "/admin/users", icon: "users", description: "Manage marketplace accounts." },
  { label: "Sellers", to: "/admin/sellers", icon: "users", description: "Review seller accounts." },
  { label: "Seller Verification", to: "/admin/seller-verification", icon: "verify", description: "Approve or reject seller applications." },
  { label: "Products", to: "/admin/products", icon: "products", description: "Browse marketplace product listings." },
  { label: "Product Approvals", to: "/admin/product-approvals", icon: "verify", description: "Review pending product listings." },
  { label: "Orders", to: "/admin/orders", icon: "orders", description: "Review marketplace orders." },
  { label: "Payments", to: "/admin/payments", icon: "orders", description: "Review payment transactions and balances." },
  { label: "Complaints", to: "/admin/complaints", icon: "complaints", description: "Review and resolve buyer reports." },
  { label: "Analytics", to: "/admin/analytics", icon: "analytics", description: "Review marketplace performance." },
  { label: "Delivery Management", to: "/admin/delivery-management", icon: "delivery", description: "Create partners and assign deliveries." },
  { label: "Settings", to: "/admin/settings", icon: "settings", description: "Manage your admin profile." },
];

export const deliveryNavigation = [
  { label: "Dashboard", to: "/delivery/dashboard", icon: "home", description: "Your delivery overview." },
  { label: "Available Orders", to: "/delivery/available-orders", icon: "orders", description: "Review delivery requests and submit bids." },
  { label: "My Deliveries", to: "/delivery/my-deliveries", icon: "delivery", description: "Review active deliveries assigned to you." },
  { label: "Assigned Orders", to: "/delivery/assigned-orders", icon: "orders", description: "View all orders assigned to you." },
  { label: "Update Status", to: "/delivery/update-status", icon: "status", description: "Advance delivery statuses." },
  { label: "History", to: "/delivery/history", icon: "history", description: "Review completed deliveries." },
  { label: "Profile", to: "/delivery/profile", icon: "profile", description: "Manage your contact details." },
];
