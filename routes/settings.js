const express = require('express');
const { getDb } = require('../db/database');
const auth = require('../middleware/auth');
const bcrypt = require('bcryptjs');

const router = express.Router();

const PUBLIC_KEYS = [
  'restaurant_name', 'restaurant_address', 'restaurant_phone',
  'restaurant_lat', 'restaurant_lng', 'delivery_radius_km', 'delivery_fee',
  'delivery_enabled', 'reservations_enabled', 'hours_monday', 'hours_tuesday',
  'hours_wednesday', 'hours_thursday', 'hours_friday', 'hours_saturday',
  'hours_sunday', 'instagram', 'facebook', 'hero_tagline', 'about_text',
  'min_order_amount',
];

// Public: get public settings
router.get('/public', (req, res) => {
  const db = getDb();
  const rows = db.prepare(`SELECT key, value FROM settings WHERE key IN (${PUBLIC_KEYS.map(() => '?').join(',')})`)
    .all(...PUBLIC_KEYS);
  const settings = Object.fromEntries(rows.map(r => [r.key, r.value]));
  res.json(settings);
});

// Admin: get all settings (except password hash)
router.get('/', auth, (req, res) => {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM settings WHERE key != 'admin_password_hash'").all();
  res.json(Object.fromEntries(rows.map(r => [r.key, r.value])));
});

// Admin: update settings
router.put('/', auth, async (req, res) => {
  const db = getDb();
  const update = db.prepare('INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)');

  const allowedKeys = [...PUBLIC_KEYS, 'restaurant_email', 'restaurant_whatsapp'];
  const updates = db.transaction((data) => {
    for (const [key, value] of Object.entries(data)) {
      if (allowedKeys.includes(key)) {
        update.run(key, String(value));
      }
    }
  });
  updates(req.body);
  res.json({ ok: true });
});

// Admin: change password
router.put('/password', auth, async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) return res.status(400).json({ error: 'Campos requeridos' });
  if (new_password.length < 6) return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });

  const db = getDb();
  const row = db.prepare("SELECT value FROM settings WHERE key='admin_password_hash'").get();
  const match = await bcrypt.compare(current_password, row?.value || '');
  if (!match) return res.status(401).json({ error: 'Contraseña actual incorrecta' });

  const hash = await bcrypt.hash(new_password, 10);
  db.prepare("UPDATE settings SET value=? WHERE key='admin_password_hash'").run(hash);
  res.json({ ok: true });
});

// Public: get reviews
router.get('/reviews', (req, res) => {
  const db = getDb();
  res.json(db.prepare('SELECT * FROM reviews WHERE approved=1 ORDER BY created_at DESC').all());
});

// Public: submit review
router.post('/reviews', (req, res) => {
  const { customer_name, rating, comment } = req.body;
  if (!customer_name || !rating || !comment) return res.status(400).json({ error: 'Campos requeridos' });
  if (rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating debe ser 1-5' });
  const db = getDb();
  db.prepare('INSERT INTO reviews (customer_name, rating, comment) VALUES (?, ?, ?)').run(customer_name, rating, comment);
  res.json({ message: 'Reseña enviada. Será publicada tras revisión. ¡Gracias!' });
});

// Admin: manage reviews
router.get('/reviews/all', auth, (req, res) => {
  res.json(getDb().prepare('SELECT * FROM reviews ORDER BY created_at DESC').all());
});
router.put('/reviews/:id', auth, (req, res) => {
  const { approved } = req.body;
  getDb().prepare('UPDATE reviews SET approved=? WHERE id=?').run(approved ? 1 : 0, req.params.id);
  res.json({ ok: true });
});
router.delete('/reviews/:id', auth, (req, res) => {
  getDb().prepare('DELETE FROM reviews WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
