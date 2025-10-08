// src/components/CustomerDetail.js
import React, { useEffect, useState } from "react";
import {
  Paper, Typography, Stack, Chip, Table, TableHead, TableRow,
  TableCell, TableBody, TableContainer, CircularProgress
} from "@mui/material";
import { useParams, Link } from "react-router-dom";
import { getCustomerDetail } from "../api/client";

export default function CustomerDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const { data } = await getCustomerDetail(id);
        setData(data);
      } catch (e) {
        setErr(e?.response?.data?.error || "Detay yüklenemedi.");
      }
    })();
  }, [id]);

  if (err) return <Typography color="error" sx={{ p:2 }}>{err}</Typography>;
  if (!data) return <CircularProgress sx={{ display:"block", mx:"auto", mt:4 }} />;

  const { customer, orders, summary } = data;

  return (
    <Stack spacing={2}>
      <Stack direction="row" alignItems="baseline" spacing={2}>
        <Typography variant="h5">Müşteri Detayı</Typography>
        <Chip label={`ID: ${customer.id}`} />
        <Link to="/customers" style={{ textDecoration:"none" }}>
          <Chip label="← Müşterilere dön" variant="outlined"/>
        </Link>
      </Stack>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>{customer.name}</Typography>
        <Stack direction={{ xs:"column", sm:"row" }} spacing={3}>
          <Typography><b>Telefon:</b> {customer.phone || "-"}</Typography>
          <Typography><b>Adres:</b> {customer.address || "-"}</Typography>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>Özet</Typography>
        <Stack direction={{ xs:"column", sm:"row" }} spacing={3}>
          <Typography><b>Sipariş Sayısı:</b> {summary?.order_count ?? 0}</Typography>
          <Typography>
            <b>Toplam Tutar:</b>{" "}
            {(Number(summary?.order_sum ?? 0)).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
          </Typography>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>Siparişler</Typography>
        {(!orders || orders.length === 0) ? (
          <Typography>Bu müşteriye ait sipariş yok.</Typography>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor:"#2e7d32" }}>
                  <TableCell sx={{ color:"#fff" }}>Ürün</TableCell>
                  <TableCell sx={{ color:"#fff" }} align="right">Adet</TableCell>
                  <TableCell sx={{ color:"#fff" }} align="right">Tutar (₺)</TableCell>
                  <TableCell sx={{ color:"#fff" }}>Tarih</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.map(o => (
                  <TableRow key={o.id}>
                    <TableCell>{o.product_name || `#${o.product_id}`}</TableCell>
                    <TableCell align="right">{o.quantity}</TableCell>
                    <TableCell align="right">
                      {Number(o.total ?? 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell>{o.order_date || "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Stack>
  );
}
