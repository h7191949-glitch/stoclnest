import { createContext } from "react";

export const AuthContext = createContext(null);
export const TOKEN_KEY = "stocknest_token";
export const USER_KEY = "stocknest_user";

export function saveSession(token, user) {
  if (!token || !user?.id || !user?.role) {
    throw new Error("The server returned an invalid login response.");
  }

  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  return user;
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

export function dashboardPath(role) {
  const paths = {
    BUYER: "/buyer/dashboard",
    SELLER: "/seller/dashboard",
    ADMIN: "/admin/dashboard",
    DELIVERY_PARTNER: "/delivery/dashboard",
  };
  return paths[role] || "/";
}
