const express = require('express');
const { getDb } = require('../db/database');
const auth = require('../middleware/auth');
const { sendOrderEmail } = require('../services/email');
const { buildOrderWhatsApp, haversineKm } = require('../services/notifications');

const router = express.Router();

function generateOrderNumber() {
  const now = new Date();
  return `MNG-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(Math.floor(Math.random() * 9999)).padStart(4, '0')}`;
}

// Public: validate address distance
router.post('/validate-address', async (req, res) => {
  const { lat, lng } = req.body;
  if (!lat || !lng) return res.status(400).json({ error: 'Coordenadas requeridas' });

  const db = getDb();
  const restaurantLat = parseFloat(db.prepare("SELECT value FROM settings WHERE key='restaurant_lat'").get()?.value || '4.6490');
  const restaurantLng = parseFloat(db.prepare("SELECT value FROM settings WHERE key='restaurant_lng'").get()?.value || '-74.0893');
  const maxRadius = parseFloat(db.prepare("SELECT value FROM settings WHERE key='delivery_radius_km'").get()?.value || '10');

  const distance = haversineKm(restaurantLat, restaurantLng, parseFloat(lat), parseFloat(lng));
  const inRange = distance <= maxRadius;

  res.json({ inRange, distance: parseFloat(distance.toFixed(2)), maxRadius });
});

// Public: create order
router.post('/', async (req, res) => {
  const { customer_name, customer_phone, customer_email, address, lat, lng, items, notes } = req.body;
  if (!customer_name || !customer_phone || !address || !items || !items.length) {
    return res.status(400).json({ error: 'Campos requeridos: nombre, teléfono, dirección, items' });
  }

  const db = getDb();
  const deliveryEnabled = db.prepare("SELECT value FROM settings WHERE key='delivery_enabled'").get()?.value;
  if (deliveryEnabled === '0') return res.status(400).json({ error: 'Los domicilios están desactivados temporalmente.' });

  // Validate delivery radius if coordinates provided
  let distance_km = null;
  if (lat && lng) {
    const restaurantLat = parseFloat(db.prepare("SELECT value FROM settings WHERE key='restaurant_lat'").get()?.value || '4.6490');
    const restaurantLng = parseFloat(db.prepare("SELECT value FROM settings WHERE key='restaurant_lng'").get()?.value || '-74.0893');
    const maxRadius = parseFloat(db.prepare("SELECT value FROM settings WHERE key='delivery_radius_km'").get()?.value || '10');
    distance_km = haversineKm(restaurantLat, restaurantLng, parseFloat(lat), parseFloat(lng));
    if (distance_km > maxRadius) {
      return res.status(400).json({ error: `Tu dirección está a ${distance_km.toFixed(1)}km. El radio máximo de domicilio es ${maxRadius}km.` });
    }
  }

  const delivery_fee = parseFloat(db.prepare("SELECT value FROM settings WHERE key='delivery_fee'").get()?.value || '5000');
  const min_order = parseFloat(db.prepare("SELECT value FROM settings WHERE key='min_order_amount'").get()?.value || '25000');

  // Validate and price items against current menu
  const menuItems = db.prepare('SELECT id, name, price FROM menu_items WHERE available=1').all();
  const menuMap = Object.fromEntries(menuItems.map(i => [i.id, i]));

  let subtotal = 0;
  const validatedItems = [];
  for (const item of items) {
    const menuItem = menuMap[item.id];
    if (!menuItem) return res.status(400).json({ error: `Ítem no disponible: ${item.id}` });
    const qty = parseInt(item.quantity);
    if (qty < 1) continue;
    subtotal += menuItem.price * qty;
    validatedItems.push({ id: item.id, name: menuItem.name, price: menuItem.price, quantity: qty });
  }

  if (subtotal < min_order) {
    return res.status(400).json({ error: `El pedido mínimo es $${min_order.toLocaleString('es-CO')} COP.` });
  }

  const total = subtotal + delivery_fee;
  const order_number = generateOrderNumber();

  const result = db.prepare(`
    INSERT INTO orders (order_number, customer_name, customer_phone, customer_email, address, lat, lng, distance_km, items, subtotal, delivery_fee, total, notes, payment_method, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'cash', 'pending')
  `).run(order_number, customer_name, customer_phone, customer_email || '', address, lat || null, lng || null, distance_km, JSON.stringify(validatedItems), subtotal, delivery_fee, total, notes || '');

  const order = { id: result.lastInsertRowid, order_number, customer_name, customer_phone, address, distance_km, items: JSON.stringify(validatedItems), subtotal, delivery_fee, total, notes: notes || '' };
  const restaurantEmail = db.prepare("SELECT value FROM settings WHERE key='restaurant_email'").get()?.value;
  const whatsapp = db.prepare("SELECT value FROM settings WHERE key='restaurant_whatsapp'").get()?.value;

  sendOrderEmail({ order, restaurantEmail }).catch(() => {});
  const whatsappLink = buildOrderWhatsApp({ whatsapp, order });

  res.json({ id: order.id, order_number, total, delivery_fee, whatsappLink, message: '¡Pedido recibido! Te contactaremos pronto para confirmar.' });
});

// Admin: list orders
router.get('/', auth, (req, res) => {
  const db = getDb();
  const { status, date } = req.query;
  let query = 'SELECT * FROM orders WHERE 1=1';
  const params = [];
  if (status) { query += ' AND status=?'; params.push(status); }
  if (date) { query += ' AND DATE(created_at)=?'; params.push(date); }
  query += ' ORDER BY created_at DESC';
  res.json(db.prepare(query).all(...params));
});

// Admin: update order status
router.put('/:id', auth, (req, res) => {
  const { status } = req.body;
  const valid = ['pending', 'confirmed', 'preparing', 'on_way', 'delivered', 'cancelled'];
  if (!valid.includes(status)) return res.status(400).json({ error: 'Estado inválido' });
  getDb().prepare('UPDATE orders SET status=? WHERE id=?').run(status, req.params.id);
  res.json({ ok: true });
});

// Admin: stats
router.get('/stats/today', auth, (req, res) => {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];
  const data = db.prepare(`
    SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as revenue
    FROM orders WHERE DATE(created_at)=? AND status != 'cancelled'
  `).get(today);
  res.json(data);
});

module.exports = router;
