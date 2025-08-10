require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');

const { PORT = 4000, CORS_ORIGIN = 'http://localhost:5173' } = process.env;

const app = express();
app.use(cors({ origin: CORS_ORIGIN })); // allow calls from our React app
app.use(express.json());                // parse JSON bodies

// GET /api/products?q=mouse&limit=20&offset=0
app.get('/api/products', (req, res) => {
  const q = `%${(req.query.q || '').trim()}%`;
  const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
  const offset = parseInt(req.query.offset || '0', 10);

  const sql = `
    SELECT id, sku, name, category, price_cents, in_stock
    FROM products
    WHERE name LIKE ? OR category LIKE ?
    ORDER BY name
    LIMIT ? OFFSET ?`;
  db.all(sql, [q, q, limit, offset], (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json(rows.map(p => ({
      ...p,
      price: (p.price_cents / 100).toFixed(2) // show dollars
    })));
  });
});

// GET /api/products/:id  (also returns reviews)
app.get('/api/products/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  db.get(`SELECT * FROM products WHERE id = ?`, [id], (err, product) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    if (!product) return res.status(404).json({ error: 'Not found' });

    db.all(`SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC`, [id], (e2, reviews) => {
      if (e2) return res.status(500).json({ error: 'DB error' });
      res.json({
        ...product,
        price: (product.price_cents / 100).toFixed(2),
        reviews
      });
    });
  });
});

// POST /api/reviews  { productId, author, rating, comment }
app.post('/api/reviews', (req, res) => {
  const { productId, author = 'Anonymous', rating, comment = '' } = req.body || {};
  const r = parseInt(rating, 10);
  if (!productId || !(r >= 1 && r <= 5)) {
    return res.status(400).json({ error: 'productId and rating (1..5) are required' });
  }
  db.run(
    `INSERT INTO reviews (product_id, author, rating, comment) VALUES (?, ?, ?, ?)`,
    [productId, author.trim() || 'Anonymous', r, comment.trim()],
    function (err) {
      if (err) return res.status(500).json({ error: 'DB error' });
      res.status(201).json({ id: this.lastID });
    }
  );
});

// quick stats endpoint
app.get('/api/stats', (req, res) => {
  const out = {};
  db.get(`SELECT COUNT(*) as count FROM products`, (e1, r1) => {
    if (e1) return res.status(500).json({ error: 'DB error' });
    out.productCount = r1.count;
    db.get(`SELECT AVG(price_cents) as avg_cents FROM products`, (e2, r2) => {
      if (e2) return res.status(500).json({ error: 'DB error' });
      out.avgPrice = ((r2.avg_cents || 0) / 100).toFixed(2);
      res.json(out);
    });
  });
});

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});