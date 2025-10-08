// src/components/Orders.js
import React, { useEffect, useMemo, useState } from "react";
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Typography, CircularProgress, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Stack, Snackbar, Alert,
  IconButton, Tooltip
} from "@mui/material";
import { Autocomplete } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import {
  getOrdersJoined, getCustomers, getProducts,
  createOrder, deleteOrder
} from "../api/client";

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ customer: null, product: null, quantity: 1, date: "" });
  const [toast, setToast] = useState({ open: false, msg: "", type: "success" });
  const [loading, setLoading] = useState(true);

  const toInt = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  useEffect(() => {
    (async () => {
      try {
        const [c, p] = await Promise.all([getCustomers(), getProducts()]);
        const cs = Array.isArray(c.data) ? c.data : (c.data?.data || c.data?.rows || []);
        const ps = Array.isArray(p.data) ? p.data : (p.data?.data || p.data?.rows || []);
        setCustomers(cs);
        setProducts(ps);

        const o = await getOrdersJoined();
        const os = Array.isArray(o.data) ? o.data : (o.data?.data || o.data?.rows || []);
        setOrders(os);
      } catch (e) {
        console.error("Orders init error:", e);
        setOrders([]);
        setToast({ open: true, msg: "Siparişler yüklenemedi.", type: "error" });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const cMap = useMemo(() => {
    const m = new Map();
    customers.forEach(c => m.set(c.id, c.name || c.isim || c.ad));
    return m;
  }, [customers]);
  const pMap = useMemo(() => {
    const m = new Map();
    products.forEach(p => m.set(p.id, p.name || p.isim || p.ad));
    return m;
  }, [products]);

  const add = async () => {
    if (!form.customer || !form.product || !toInt(form.quantity, 0)) {
      setToast({ open: true, msg: "Müşteri, Ürün ve Adet zorunlu.", type: "error" });
      return;
    }
    try {
      const payload = {
        customerId: form.customer.id,
        productId: form.product.id,
        quantity: toInt(form.quantity, 1),
        orderDate: form.date || undefined,
      };
      const { data } = await createOrder(payload);

      const viewRow = {
        id: data.id,
        customer_id: data.customer_id,
        product_id: data.product_id,
        quantity: data.quantity,
        total: data.total,
        order_date: data.order_date,
        customer_name: cMap.get(data.customer_id),
        product_name: pMap.get(data.product_id),
      };
      setOrders(prev => [...prev, viewRow]);
      setOpen(false);
      setForm({ customer: null, product: null, quantity: 1, date: "" });
      setToast({ open: true, msg: "Sipariş eklendi.", type: "success" });
    } catch (e) {
      console.error("createOrder error:", e?.response?.status, e?.response?.data || e.message);
      const msg = e?.response?.data?.error || e?.response?.data?.message || e.message || "Sipariş eklenemedi.";
      setToast({ open: true, msg, type: "error" });
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm("Bu siparişi silmek istediğine emin misin?")) return;
    try {
      await deleteOrder(id);
      setOrders(prev => prev.filter(x => x.id !== id));
      setToast({ open: true, msg: "Sipariş silindi.", type: "success" });
    } catch (e) {
      const msg = e?.response?.data?.error || "Silinemedi.";
      setToast({ open: true, msg, type: "error" });
    }
  };

  if (loading || !orders) return <CircularProgress sx={{ display: "block", mx: "auto", mt: 4 }} />;

  return (
    <>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h5">Siparişler</Typography>
        <Button variant="contained" onClick={() => setOpen(true)}>Yeni Sipariş</Button>
      </Stack>

      <TableContainer component={Paper} sx={{ maxWidth: 1100, mx: "auto" }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: "#d32f2f" }}>
              <TableCell sx={{ color: "#fff" }}>Müşteri</TableCell>
              <TableCell sx={{ color: "#fff" }}>Ürün</TableCell>
              <TableCell sx={{ color: "#fff" }} align="right">Adet</TableCell>
              <TableCell sx={{ color: "#fff" }} align="right">Tutar (₺)</TableCell>
              <TableCell sx={{ color: "#fff" }}>Tarih</TableCell>
              <TableCell sx={{ color: "#fff" }} align="center">İşlem</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell>{o.customer_name || cMap.get(o.customer_id) || o.customer_id}</TableCell>
                <TableCell>{o.product_name  || pMap.get(o.product_id)  || o.product_id}</TableCell>
                <TableCell align="right">{o.quantity}</TableCell>
                <TableCell align="right">
                  {Number(o.total ?? 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </TableCell>
                <TableCell>{o.order_date || (o.created_at?.substring?.(0,10)) || "-"}</TableCell>
                <TableCell align="center">
                  <Tooltip title="Sil">
                    <IconButton size="small" onClick={() => onDelete(o.id)}>
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Sipariş Ekle */}
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Yeni Sipariş Ekle</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Autocomplete
              options={customers}
              getOptionLabel={(opt) => (opt?.name || opt?.isim || opt?.ad || "").toString()}
              value={form.customer}
              onChange={(_, val) => setForm(s => ({ ...s, customer: val }))}
              renderInput={(params) => <TextField {...params} label="Müşteri" placeholder="Müşteri seç" />}
            />
            <Autocomplete
              options={products}
              getOptionLabel={(opt) => (opt?.name || opt?.isim || opt?.ad || "").toString()}
              value={form.product}
              onChange={(_, val) => setForm(s => ({ ...s, product: val }))}
              renderInput={(params) => <TextField {...params} label="Ürün" placeholder="Ürün seç" />}
            />
            <TextField
              label="Adet"
              type="number"
              value={form.quantity}
              onChange={(e) => setForm(s => ({ ...s, quantity: e.target.value }))}
              inputProps={{ min: 1, step: 1 }}
            />
            <TextField
              label="Tarih"
              type="date"
              value={form.date}
              onChange={(e) => setForm(s => ({ ...s, date: e.target.value }))}
              InputLabelProps={{ shrink: true }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>İptal</Button>
          <Button variant="contained" onClick={add}>Kaydet</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={2500} onClose={() => setToast((t) => ({ ...t, open: false }))}>
        <Alert severity={toast.type} variant="filled">{toast.msg}</Alert>
      </Snackbar>
    </>
  );
}
