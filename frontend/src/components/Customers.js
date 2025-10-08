// src/components/Customers.js
import React, { useEffect, useMemo, useState } from "react";
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Typography, Stack, TextField, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, Snackbar, Alert, CircularProgress,
  IconButton, Tooltip
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import { useNavigate } from "react-router-dom";
import { getCustomers, createCustomer, deleteCustomer } from "../api/client";

const norm = (c) => ({
  id: c.id,
  name: c.name || c.isim || c.ad,
  phone: c.phone || c.telefon,
  address: c.address || c.adres || c.city || c.sehir,
});

export default function Customers() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [toast, setToast] = useState({ open: false, msg: "", type: "success" });

  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const { data } = await getCustomers();
        const arr = Array.isArray(data) ? data : (data?.data || data?.rows || []);
        setRows(arr.map(norm));
      } catch {
        setErr("Müşteriler alınamadı.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const n = q.toLowerCase();
    return rows.filter(c =>
      [c.name, c.phone, c.address].some(v => (v || "").toLowerCase().includes(n))
    );
  }, [rows, q]);

  const onChange = (k, v) => setForm(s => ({ ...s, [k]: v }));

  const addCustomer = async () => {
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
      setToast({ open: true, msg: "Ad, Telefon ve Adres zorunlu.", type: "error" });
      return;
    }
    try {
      const payload = { name: form.name, phone: form.phone, address: form.address };
      const { data } = await createCustomer(payload);
      const added = data?.id ? norm(data) : norm({ id: (rows.at(-1)?.id || 0) + 1, ...payload });
      setRows(prev => [...prev, added]);
      setOpen(false);
      setForm({ name: "", phone: "", address: "" });
      setToast({ open: true, msg: "Müşteri eklendi.", type: "success" });
    } catch (e) {
      const msg = e?.response?.data?.error || "Müşteri eklenemedi.";
      setToast({ open: true, msg, type: "error" });
    }
  };

  const onDelete = async (e, id) => {
    e.stopPropagation(); // satır tıklamasını engelle
    if (!window.confirm("Bu müşteriyi silmek istediğine emin misin?")) return;
    try {
      await deleteCustomer(id);
      setRows(prev => prev.filter(x => x.id !== id));
      setToast({ open: true, msg: "Müşteri silindi.", type: "success" });
    } catch (e) {
      const msg = e?.response?.data?.error || "Silinemedi.";
      setToast({ open: true, msg, type: "error" });
    }
  };

  if (loading) return <CircularProgress sx={{ display: "block", mx: "auto", mt: 4 }} />;

  return (
    <>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 2, maxWidth: 1100, mx: "auto" }}>
        <Typography variant="h5">Müşteriler</Typography>
        <Stack direction="row" spacing={1}>
          <TextField size="small" placeholder="Ara (ad/telefon/adres)" value={q} onChange={(e)=>setQ(e.target.value)} />
          <Button variant="contained" onClick={() => setOpen(true)}>Müşteri Ekle</Button>
        </Stack>
      </Stack>

      {err && <Typography color="error" sx={{ p: 2 }}>{err}</Typography>}

      <TableContainer component={Paper} sx={{ maxWidth: 1100, mx: "auto" }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: "#2e7d32" }}>
              <TableCell sx={{ color: "#fff" }}>Ad Soyad</TableCell>
              <TableCell sx={{ color: "#fff" }}>Telefon</TableCell>
              <TableCell sx={{ color: "#fff" }}>Adres</TableCell>
              <TableCell sx={{ color: "#fff" }} align="center">İşlem</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((c) => (
              <TableRow
                key={c.id}
                hover
                sx={{ cursor: "pointer" }}
                onClick={() => navigate(`/customers/${c.id}`)}
              >
                <TableCell>{c.name}</TableCell>
                <TableCell>{c.phone}</TableCell>
                <TableCell>{c.address}</TableCell>
                <TableCell align="center">
                  <Tooltip title="Sil">
                    <IconButton size="small" onClick={(e)=>onDelete(e, c.id)}>
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Müşteri Ekle */}
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Yeni Müşteri</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Ad Soyad" value={form.name} onChange={(e)=>onChange("name", e.target.value)} />
            <TextField label="Telefon" value={form.phone} onChange={(e)=>onChange("phone", e.target.value)} />
            <TextField label="Adres" value={form.address} onChange={(e)=>onChange("address", e.target.value)} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setOpen(false)}>İptal</Button>
          <Button variant="contained" onClick={addCustomer}>Kaydet</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={2500} onClose={() => setToast((t) => ({ ...t, open: false }))}>
        <Alert severity={toast.type} variant="filled">{toast.msg}</Alert>
      </Snackbar>
    </>
  );
}
