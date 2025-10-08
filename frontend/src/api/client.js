// src/api/client.js
import axios from "axios";

const baseURL = "http://localhost:5000"; // proxy kullanıyorsan "" yapabilirsin
console.log("[API] baseURL =", baseURL);

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

/* Products */
export const getProducts     = () => api.get("/products");
export const createProduct   = (body) => api.post("/products", body);
export const deleteProduct   = (id)   => api.delete(`/products/${id}`);

/* Customers */
export const getCustomers       = () => api.get("/customers");
export const createCustomer     = (body) => api.post("/customers", body);
export const deleteCustomer     = (id)   => api.delete(`/customers/${id}`);
export const getCustomerDetail  = (id)   => api.get(`/customers/${id}/detail`); // ← yeni

/* Orders */
export const getOrders       = () => api.get("/orders");
export const getOrdersJoined = () => api.get("/orders/joined");
export const createOrder     = (body) => api.post("/orders", body);
export const deleteOrder     = (id)   => api.delete(`/orders/${id}`);
