const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 8085;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database setup
const dbPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'galaxidata',
  user: process.env.DB_USER || 'galaxidata',
  password: process.env.DB_PASS || 'galaxidata123',
});

// Init schema
async function initSchema() {
  try {
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS contacts (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        company TEXT,
        message TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    console.log('[db] schema initialized');
  } catch (err) {
    console.error('[db] schema error:', err.message);
  }
}

// API Routes
app.get('/api/health', async (req, res) => {
  let db = false;
  try {
    await dbPool.query('SELECT 1');
    db = true;
  } catch {}
  res.json({ ok: true, db, time: new Date().toISOString() });
});

app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, company, message } = req.body || {};
    if (!name || !email || !message) {
      return res.status(400).json({ ok: false, error: 'Name, email, and message are required' });
    }
    const r = await dbPool.query(
      'INSERT INTO contacts (name, email, company, message) VALUES ($1,$2,$3,$4) RETURNING id, created_at',
      [name, email, company || null, message]
    );
    res.json({ ok: true, id: r.rows[0].id, created_at: r.rows[0].created_at });
  } catch (err) {
    console.error('[contact] error:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/contacts', async (req, res) => {
  try {
    const r = await dbPool.query('SELECT id, name, email, company, message, created_at FROM contacts ORDER BY created_at DESC LIMIT 100');
    res.json({ ok: true, items: r.rows });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Static files - serve everything from current directory
app.use(express.static(path.join(__dirname)));

// Fallback: serve index.html for any unmatched route (SPA behavior optional)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

initSchema().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Galaxi Data Web running at http://0.0.0.0:${PORT}`);
    console.log(`  Database: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'galaxidata'}`);
  });
});
