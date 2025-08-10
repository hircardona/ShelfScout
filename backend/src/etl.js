require('dotenv').config();
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const db = require('./db');

const input = path.join(__dirname, '..', 'data', 'products.csv');

function toCents(str) {
  if (!str) return 0;
  const n = Number(String(str).replace(/[$,]/g, '')); // kill $ and commas
  return Math.round((isNaN(n) ? 0 : n) * 100);        // dollars → cents
}
function titleCase(s) {
  return (s || '').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()).trim();
}

(async function main() {
  console.log('ETL starting…');

  // Prepared statement to insert or update by unique sku
  const stmt = db.prepare(`
    INSERT INTO products (sku, name, category, price_cents, in_stock)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(sku) DO UPDATE SET
      name = excluded.name,
      category = excluded.category,
      price_cents = excluded.price_cents,
      in_stock = excluded.in_stock
  `);

  let count = 0;

  // Stream the CSV file (memory-friendly)
  fs.createReadStream(input)
    .pipe(csv())
    .on('data', (row) => {
      const sku = String(row.sku || '').trim();
      if (!sku) return; // skip bad rows

      const name = titleCase(row.name);
      const category = titleCase(row.category);
      const price_cents = toCents(row.price);
      const in_stock = String(row.in_stock || '').toLowerCase().match(/^(1|true|yes|y)$/) ? 1 : 0;

      stmt.run([sku, name, category, price_cents, in_stock]);
      count++;
    })
    .on('end', () => {
      stmt.finalize();
      console.log(`ETL done. Loaded ${count} product(s).`);
      db.close();
    })
    .on('error', (err) => {
      console.error('ETL failed:', err);
      db.close();
      process.exit(1);
    });
})();
