const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { DB_PATH = './data/app.db' } = process.env;

const db = new sqlite3.Database(path.resolve(DB_PATH));

// serialize(): run these statements in order
db.serialize(() => {
  db.run(`PRAGMA foreign_keys = ON`);
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT,
      price_cents INTEGER NOT NULL,
      in_stock INTEGER NOT NULL DEFAULT 0
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      author TEXT,
      rating INTEGER CHECK(rating BETWEEN 1 AND 5),
      comment TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);
});

module.exports = db;