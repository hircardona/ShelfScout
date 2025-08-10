import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

export default function App() {
  const [q, setQ] = useState('');
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [stats, setStats] = useState({ productCount: 0, avgPrice: '0.00' });

  // Load stats once when the app mounts
  useEffect(() => {
    fetch(`${API}/api/stats`).then(r => r.json()).then(setStats);
  }, []);

  // Search with a tiny debounce whenever q changes
  useEffect(() => {
    const id = setTimeout(() => {
      const url = new URL(`${API}/api/products`);
      if (q) url.searchParams.set('q', q);
      fetch(url).then(r => r.json()).then(setProducts);
    }, 200);
    return () => clearTimeout(id);
  }, [q]);

  function openProduct(p) {
    fetch(`${API}/api/products/${p.id}`)
      .then(r => r.json())
      .then(setSelected);
  }

  async function submitReview(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      productId: Number(fd.get('productId')),
      author: fd.get('author'),
      rating: Number(fd.get('rating')),
      comment: fd.get('comment')
    };
    const res = await fetch(`${API}/api/reviews`, {
      method: 'POST',
      headers: { 'Content-Type':'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      openProduct({ id: payload.productId }); // refresh the details pane
      e.target.reset();
    } else {
      alert('Failed to post review');
    }
  }

  return (
    <div style={{ maxWidth: 900, margin: '2rem auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1>ShelfScout</h1>
      <p style={{ opacity: 0.7 }}>
        Products: <b>{stats.productCount}</b> · Avg price: <b>${stats.avgPrice}</b>
      </p>

      <input
        value={q}
        onChange={e => setQ(e.target.value)}
        placeholder="Search books, electronics, home..."
        style={{ width: '100%', padding: 10, fontSize: 16, borderRadius: 8, border: '1px solid #ccc' }}
      />

      <ul style={{ listStyle: 'none', padding: 0, marginTop: 16 }}>
        {products.map(p => (
          <li key={p.id}
              onClick={() => openProduct(p)}
              style={{ padding: 12, border: '1px solid #eee', borderRadius: 8, marginBottom: 8, cursor: 'pointer' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>{p.name}</strong>
              <span>${p.price}</span>
            </div>
            <div style={{ fontSize: 12, opacity: 0.7 }}>
              {p.category} · {p.in_stock ? 'In stock' : 'Out of stock'} · SKU {p.sku}
            </div>
          </li>
        ))}
      </ul>

      {selected && (
        <div style={{ marginTop: 24, padding: 16, border: '1px solid #ddd', borderRadius: 8 }}>
          <h2>{selected.name} — ${selected.price}</h2>
          <p style={{ opacity: 0.8 }}>Category: {selected.category} · SKU {selected.sku}</p>

          <h3>Reviews</h3>
          <ul>
            {(selected.reviews || []).map(r => (
              <li key={r.id} style={{ marginBottom: 8 }}>
                <b>{r.author}</b> rated {r.rating}/5 — <i>{r.comment}</i>
              </li>
            ))}
            {(!selected.reviews || selected.reviews.length === 0) && <li>No reviews yet.</li>}
          </ul>

          <form onSubmit={submitReview} style={{ marginTop: 12 }}>
            <input type="hidden" name="productId" value={selected.id} />
            <div style={{ display: 'grid', gap: 8, maxWidth: 400 }}>
              <input name="author" placeholder="Your name (optional)" />
              <input name="rating" type="number" min="1" max="5" placeholder="Rating 1-5" required />
              <textarea name="comment" placeholder="Say something…" rows="3" />
              <button type="submit">Submit review</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
