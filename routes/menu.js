const express = require('express');
const { getDb } = require('../db/database');
const auth = require('../middleware/auth');

const router = express.Router();

// Public: get full menu
router.get('/', (req, res) => {
  const db = getDb();
  const categories = db.prepare('SELECT * FROM categories WHERE active=1 ORDER BY display_order').all();
  const items = db.prepare('SELECT * FROM menu_items WHERE available=1 ORDER BY display_order').all();
  const menu = categories.map(cat => ({
    ...cat,
    items: items.filter(i => i.category_id === cat.id),
  }));
  res.json(menu);
});

// Public: featured items
router.get('/featured', (req, res) => {
  const db = getDb();
  const items = db.prepare(`
    SELECT mi.*, c.name as category_name FROM menu_items mi
    JOIN categories c ON mi.category_id = c.id
    WHERE mi.featured=1 AND mi.available=1 LIMIT 6
  `).all();
  res.json(items);
});

// Admin: get all categories
router.get('/admin/categories', auth, (req, res) => {
  const db = getDb();
  res.json(db.prepare('SELECT * FROM categories ORDER BY display_order').all());
});

// Admin: create category
router.post('/admin/categories', auth, (req, res) => {
  const { name, description, icon, display_order } = req.body;
  if (!name) return res.status(400).json({ error: 'Nombre requerido' });
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO categories (name, description, icon, display_order) VALUES (?, ?, ?, ?)'
  ).run(name, description || '', icon || '🍽️', display_order || 0);
  res.json({ id: result.lastInsertRowid });
});

// Admin: update category
router.put('/admin/categories/:id', auth, (req, res) => {
  const { name, description, icon, display_order, active } = req.body;
  const db = getDb();
  db.prepare(
    'UPDATE categories SET name=?, description=?, icon=?, display_order=?, active=? WHERE id=?'
  ).run(name, description, icon, display_order, active ? 1 : 0, req.params.id);
  res.json({ ok: true });
});

// Admin: delete category
router.delete('/admin/categories/:id', auth, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM categories WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// Admin: get all items
router.get('/admin/items', auth, (req, res) => {
  const db = getDb();
  const items = db.prepare(`
    SELECT mi.*, c.name as category_name FROM menu_items mi
    LEFT JOIN categories c ON mi.category_id = c.id
    ORDER BY mi.category_id, mi.display_order
  `).all();
  res.json(items);
});

// Admin: create item
router.post('/admin/items', auth, (req, res) => {
  const { category_id, name, description, price, image_url, available, featured, allergens, display_order } = req.body;
  if (!name || !price || !category_id) return res.status(400).json({ error: 'Campos requeridos: category_id, name, price' });
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO menu_items (category_id, name, description, price, image_url, available, featured, allergens, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(category_id, name, description || '', price, image_url || '', available ? 1 : 1, featured ? 1 : 0, allergens || '', display_order || 0);
  res.json({ id: result.lastInsertRowid });
});

// Admin: update item
router.put('/admin/items/:id', auth, (req, res) => {
  const { category_id, name, description, price, image_url, available, featured, allergens, display_order } = req.body;
  const db = getDb();
  db.prepare(`
    UPDATE menu_items SET category_id=?, name=?, description=?, price=?, image_url=?,
    available=?, featured=?, allergens=?, display_order=? WHERE id=?
  `).run(category_id, name, description, price, image_url, available ? 1 : 0, featured ? 1 : 0, allergens, display_order, req.params.id);
  res.json({ ok: true });
});

// Admin: delete item
router.delete('/admin/items/:id', auth, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM menu_items WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
