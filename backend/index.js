// index.js  (CommonJS)
const express = require("express");
const mysql = require("mysql2");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

const app = express();
app.use(express.json());

// ✅ CORS (preflight dahil)
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "http://localhost:3000");
  res.header("Access-Control-Allow-Credentials", "true");
  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(cors({ origin: "http://localhost:3000", credentials: true }));

// 🔌 MySQL bağlantısı
const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "wolvox_sync_lite",
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
});

db.connect((err) => {
  if (err) {
    console.error("Veritabanına bağlanırken hata:", err);
    process.exit(1);
  }
  console.log("MySQL veritabanına başarıyla bağlanıldı.");
});

// 🏠 sağlık kontrol
app.get("/", (req, res) => res.send("Staj Projem Çalışıyor 🚀"));

/* =================== ÜRÜNLER =================== */
app.get("/products", (req, res) => {
  db.query("SELECT * FROM products ORDER BY id", (err, rows) => {
    if (err) return res.status(500).json({ error: String(err) });
    res.json(rows);
  });
});

app.post("/products", (req, res) => {
  const { sku, isim, name, barkod, kdv, fiyat, birim, stok } = req.body || {};
  if (!sku || !(isim || name)) {
    return res.status(400).json({ error: "sku ve isim/name zorunlu" });
  }
  const urunAdi = isim || name;
  const sql =
    "INSERT INTO products (sku, name, barkod, kdv, fiyat, birim, stok) VALUES (?, ?, ?, ?, ?, ?, ?)";
  db.query(
    sql,
    [sku, urunAdi, barkod || "", kdv ?? 0, fiyat ?? 0, birim || "adet", stok ?? 0],
    (err, result) => {
      if (err) return res.status(500).json({ error: String(err) });
      res.status(201).json({
        id: result.insertId,
        sku,
        name: urunAdi,
        barkod: barkod || "",
        kdv: Number(kdv ?? 0),
        fiyat: Number(fiyat ?? 0),
        birim: birim || "adet",
        stok: Number(stok ?? 0),
      });
    }
  );
});

app.delete("/products/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "Geçersiz ürün id" });
  db.query("DELETE FROM products WHERE id = ?", [id], (err, result) => {
    if (err) {
      if (err.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(409).json({ error: "Bu ürün siparişlerde kullanılıyor, silinemez." });
      }
      return res.status(500).json({ error: String(err) });
    }
    if (result.affectedRows === 0) return res.status(404).json({ error: "Ürün bulunamadı" });
    res.json({ ok: true });
  });
});

/* =================== MÜŞTERİLER (address ile) =================== */
app.get("/customers", (req, res) => {
  db.query("SELECT * FROM customers ORDER BY id", (err, rows) => {
    if (err) return res.status(500).json({ error: String(err) });
    res.json(rows);
  });
});

app.post("/customers", (req, res) => {
  // address || adres || city || sehir kabul
  const { name, isim, phone, telefon, address, adres, city, sehir } = req.body || {};
  const ad = (isim || name || "").trim();
  const tel = (telefon || phone || "").trim();
  const addr = (address || adres || city || sehir || "").trim();

  if (!ad || !tel || !addr) {
    return res.status(400).json({ error: "name/isim, phone/telefon ve address/adres zorunlu" });
  }

  const sql = "INSERT INTO customers (name, phone, address) VALUES (?, ?, ?)";
  db.query(sql, [ad, tel, addr], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ error: "Bu telefonla müşteri zaten kayıtlı." });
      }
      return res.status(500).json({ error: String(err) });
    }
    res.status(201).json({ id: result.insertId, name: ad, phone: tel, address: addr });
  });
});

app.delete("/customers/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "Geçersiz müşteri id" });
  db.query("DELETE FROM customers WHERE id = ?", [id], (err, result) => {
    if (err) {
      if (err.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(409).json({ error: "Bu müşteri siparişlerde kullanılıyor, silinemez." });
      }
      return res.status(500).json({ error: String(err) });
    }
    if (result.affectedRows === 0) return res.status(404).json({ error: "Müşteri bulunamadı" });
    res.json({ ok: true });
  });
});

/* 🔎 Müşteri Detay (bilgiler + siparişler + özet) */
app.get("/customers/:id/detail", (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "Geçersiz müşteri id" });

  const qCustomer = "SELECT id, name, phone, address FROM customers WHERE id = ?";
  const qOrders = `
    SELECT o.id, o.order_date, o.quantity, o.total,
           p.id AS product_id, p.name AS product_name
    FROM orders o
    LEFT JOIN products p ON p.id = o.product_id
    WHERE o.customer_id = ?
    ORDER BY o.id DESC
  `;
  const qSummary = `
    SELECT COUNT(*) AS order_count,
           COALESCE(SUM(o.total), 0) AS order_sum
    FROM orders o
    WHERE o.customer_id = ?
  `;

  db.query(qCustomer, [id], (e1, r1) => {
    if (e1) return res.status(500).json({ error: String(e1) });
    if (!r1.length) return res.status(404).json({ error: "Müşteri bulunamadı" });
    const customer = r1[0];

    db.query(qOrders, [id], (e2, orders) => {
      if (e2) return res.status(500).json({ error: String(e2) });

      db.query(qSummary, [id], (e3, r3) => {
        if (e3) return res.status(500).json({ error: String(e3) });
        const summary = r3[0];
        res.json({ customer, orders, summary });
      });
    });
  });
});

/* =================== SİPARİŞLER =================== */
app.get("/orders", (req, res) => {
  db.query("SELECT * FROM orders ORDER BY id", (err, rows) => {
    if (err) return res.status(500).json({ error: String(err) });
    res.json(rows);
  });
});

// joined liste (adlar + total)
app.get("/orders/joined", (req, res) => {
  const sql = `
    SELECT o.id, o.customer_id, o.product_id, o.quantity,
           o.total, o.order_date, o.created_at,
           c.name AS customer_name, p.name AS product_name
    FROM orders o
    LEFT JOIN customers c ON c.id = o.customer_id
    LEFT JOIN products  p ON p.id = o.product_id
    ORDER BY o.id
  `;
  db.query(sql, (err, rows) => {
    if (err) return res.status(500).json({ error: String(err) });
    res.json(rows);
  });
});

// sipariş ekle (total hesapla + stok düş → transaction)
app.post("/orders", (req, res) => {
  const { customerId, customer_id, productId, product_id, quantity, adet, orderDate, order_date } = req.body || {};

  const cid = Number(customerId ?? customer_id);
  const pid = Number(productId  ?? product_id);
  const qty = Number(quantity   ?? adet);
  const odate = (orderDate || order_date || "").trim(); // YYYY-MM-DD

  if (!cid || !pid || !Number.isInteger(qty) || qty <= 0) {
    return res.status(400).json({ error: "customerId, productId ve quantity (>0) zorunlu" });
  }

  // müşteri/ürün var mı?
  const check = `
    SELECT
      (SELECT COUNT(*) FROM customers WHERE id = ?) AS c,
      (SELECT COUNT(*) FROM products  WHERE id = ?) AS p
  `;
  db.query(check, [cid, pid], (err, rows) => {
    if (err) return res.status(500).json({ error: String(err) });
    const { c, p } = rows[0];
    if (!c) return res.status(400).json({ error: "Seçilen müşteri bulunamadı." });
    if (!p) return res.status(400).json({ error: "Seçilen ürün bulunamadı." });

    db.beginTransaction((err) => {
      if (err) return res.status(500).json({ error: String(err) });

      const q1 = "SELECT fiyat, stok FROM products WHERE id = ? FOR UPDATE";
      db.query(q1, [pid], (err1, rs1) => {
        if (err1) return db.rollback(() => res.status(500).json({ error: String(err1) }));
        if (!rs1.length) return db.rollback(() => res.status(400).json({ error: "Ürün bulunamadı." }));

        const price = Number(rs1[0].fiyat ?? 0);
        const stock = Number(rs1[0].stok ?? 0);
        if (stock < qty) return db.rollback(() => res.status(409).json({ error: "Yetersiz stok." }));

        const total = Number((price * qty).toFixed(2));
        const safeDate = odate ? odate : null;

        const q2 = `
          INSERT INTO orders (customer_id, product_id, quantity, total, order_date)
          VALUES (?, ?, ?, ?, COALESCE(?, CURDATE()))
        `;
        db.query(q2, [cid, pid, qty, total, safeDate], (err2, r2) => {
          if (err2) return db.rollback(() => res.status(500).json({ error: String(err2) }));

          const q3 = "UPDATE products SET stok = stok - ? WHERE id = ?";
          db.query(q3, [qty, pid], (err3) => {
            if (err3) return db.rollback(() => res.status(500).json({ error: String(err3) }));

            db.commit((err4) => {
              if (err4) return db.rollback(() => res.status(500).json({ error: String(err4) }));
              res.status(201).json({
                id: r2.insertId,
                customer_id: cid,
                product_id: pid,
                quantity: qty,
                total,
                order_date: safeDate || new Date().toISOString().slice(0,10),
              });
            });
          });
        });
      });
    });
  });
});

app.delete("/orders/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "Geçersiz sipariş id" });
  db.query("DELETE FROM orders WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ error: String(err) });
    if (result.affectedRows === 0) return res.status(404).json({ error: "Sipariş bulunamadı" });
    res.json({ ok: true });
  });
});

/* =================== SUNUCU =================== */
const PORT = process.env.PORT ? Number(process.env.PORT) : 5000;
app.listen(PORT, () => {
  console.log(`Server ${PORT} portunda çalışıyor.`);
});
