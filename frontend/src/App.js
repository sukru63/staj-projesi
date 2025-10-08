// src/App.js
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Box, Container, Toolbar } from "@mui/material";

import Navbar from "./Navbar";
import Products from "./components/Products";
import Customers from "./components/Customers";
import Orders from "./components/Orders";
import CustomerDetail from "./components/CustomerDetail"; // ← yeni
import Login from "./components/Login";

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Toolbar />
      <Box sx={{ minHeight: "100vh", bgcolor: "#f7f7fb" }}>
        <Container maxWidth="lg" sx={{ py: 3 }}>
          <Routes>
            <Route path="/" element={<Navigate to="/products" replace />} />
            <Route path="/products" element={<Products />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/customers/:id" element={<CustomerDetail />} /> {/* ← yeni rota */}
            <Route path="/orders" element={<Orders />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<div>Sayfa bulunamadı.</div>} />
          </Routes>
        </Container>
      </Box>
    </BrowserRouter>
  );
}

export default App;
