import React, { useEffect, useState } from "react";
import {
  Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Paper, Typography, CircularProgress, Button,
  Stack, IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Snackbar, Alert
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import { getProducts, createProduct, deleteProduct } from "../api/client";

export default function Products() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);

  // Dialog & form state
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ open: false, msg: "", type: "success" });

  const [form, setForm] = useState({
    sku: "",
    name: "",
    barkod: "",
    kdv: 18,
    fiyat: "",
    birim: "adet",
    stok: "",
  });

  useEffect(() => {
    (async () => {
      try {
        const { data } = await getProducts();
        setRows(data);
      } catch (e) {
        setErr(e.message || "Ürünler alınamadı.");
      }
    })();
  }, []);

  const onChange = (k, v) => setForm(s => ({ ...s, [k]: v }));

  const resetForm = () => {
    setForm({ sku: "", name: "", barkod: "", kdv: 18, fiyat: "", birim: "adet", stok: "" });
  };

  const handleOpen = () => {
    resetForm();
    setOpen(true);
  };

  const handleAdd = async () => {
    // basit doğrulama
    if (!form.sku.trim() || !form.name.trim()) {
      setToast({ open: true, msg: "SKU ve Ürün Adı zorunludur.", type: "error" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        sku: form.sku.trim(),
        name: form.name.trim(), // backend 'name' bekliyor
        barkod: (form.barkod || "").trim(),
        kdv: Number(form.kdv) || 0,
        fiyat: Number(form.fiyat) || 0,
        birim: (form.birim || "adet").trim(),
        stok: Number(form.stok) || 0,
      };
      const { data } = await createProduct(payload);
      setRows(prev => [...prev, data]);
      setOpen(false);
      setToast({ open: true, msg: "Ürün eklendi.", type: "success" });
    } catch (e) {
      const msg = e?.response?.data?.error || "Ürün eklenemedi.";
      setToast({ open: true, msg, type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bu ürünü silmek istediğine emin misin?")) return;
    try {
      await deleteProduct(id);
      setRows(prev => prev.filter(p => p.id !== id));
      setToast({ open: true, msg: "Ürün silindi.", type: "success" });
    } catch (e) {
      const msg = e?.response?.data?.error || "Silme hatası.";
      setToast({ open: true, msg, type: "error" });
    }
  };

  if (err) return <Typography color="error">Hata: {err}</Typography>;
  if (!rows) return <CircularProgress sx={{ display: "block", mx: "auto", mt: 4 }} />;

  return (
    <>
      <TableContainer component={Paper} sx={{ maxWidth: 1100, mx: "auto", p: 2 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
          <Typography variant="h5">Ürünler</Typography>
          <Button variant="contained" onClick={handleOpen}>Ürün Ekle</Button>
        </Stack>

        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: "#1976d2" }}>
              <TableCell sx={{ color: "white" }}>ID</TableCell>
              <TableCell sx={{ color: "white" }}>SKU</TableCell>
              <TableCell sx={{ color: "white" }}>Ad</TableCell>
              <TableCell sx={{ color: "white" }}>Fiyat</TableCell>
              <TableCell sx={{ color: "white" }}>Stok</TableCell>
              <TableCell sx={{ color: "white" }}>KDV</TableCell>
              <TableCell sx={{ color: "white" }} align="center">Sil</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.id}</TableCell>
                <TableCell>{p.sku}</TableCell>
                <TableCell>{p.name || p.isim}</TableCell>
                <TableCell>{Number(p.fiyat ?? 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺</TableCell>
                <TableCell>{p.stok}</TableCell>
                <TableCell>%{p.kdv}</TableCell>
                <TableCell align="center">
                  <IconButton onClick={() => handleDelete(p.id)} size="small" color="error">
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* ÜRÜN EKLE DİYALOĞU */}
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Yeni Ürün</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="SKU"
              value={form.sku}
              onChange={(e) => onChange("sku", e.target.value)}
              autoFocus
            />
            <TextField
              label="Ürün Adı"
              value={form.name}
              onChange={(e) => onChange("name", e.target.value)}
            />
            <TextField
              label="Barkod"
              value={form.barkod}
              onChange={(e) => onChange("barkod", e.target.value)}
            />
            <TextField
              label="KDV"
              type="number"
              value={form.kdv}
              onChange={(e) => onChange("kdv", e.target.value)}
            />
            <TextField
              label="Fiyat"
              type="number"
              value={form.fiyat}
              onChange={(e) => onChange("fiyat", e.target.value)}
            />
            <TextField
              label="Birim"
              value={form.birim}
              onChange={(e) => onChange("birim", e.target.value)}
            />
            <TextField
              label="Stok"
              type="number"
              value={form.stok}
              onChange={(e) => onChange("stok", e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>İptal</Button>
          <Button variant="contained" onClick={handleAdd} disabled={saving}>
            {saving ? "Kaydediliyor..." : "Kaydet"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={toast.open}
        autoHideDuration={2500}
        onClose={() => setToast(t => ({ ...t, open: false }))}
      >
        <Alert severity={toast.type} variant="filled">{toast.msg}</Alert>
      </Snackbar>
    </>
  );
}
