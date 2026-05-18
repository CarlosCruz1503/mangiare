require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const { MercadoPagoConfig, Preference, Payment } = require('mercadopago');
const { Resend } = require('resend');
const twilio = (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN)
  ? require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

const { initDatabase } = require('./db/database');
const menuRoutes = require('./routes/menu');
const reservationRoutes = require('./routes/reservations');
const orderRoutes = require('./routes/orders');
const settingsRoutes = require('./routes/settings');
const authRoutes = require('./routes/auth');
const reviewRoutes = require('./routes/reviews');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve landing page (React build output)
app.use(express.static(path.join(__dirname, 'public')));

// Serve admin panel
app.use('/admin', express.static(path.join(__dirname, 'admin')));
app.get('/admin/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin', 'index.html'));
});

// API
app.use('/api/menu', menuRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/reviews', reviewRoutes);

// ============================
// SETUP: Resend + MercadoPago
// ============================
initDatabase();

const resendClient = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
global._resend = resendClient;

const mp = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN || 'TEST-placeholder' });
const RESTAURANT_EMAIL = process.env.RESTAURANT_EMAIL || 'info@mangiare.co';
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const TWILIO_WA_FROM = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';

// ============================
// HELPERS
// ============================
function cop(amount) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(amount);
}

function normalizePhone(phone) {
  let p = (phone || '').replace(/\D/g, '');
  if (p.length === 10 && !p.startsWith('57')) p = '57' + p;
  return p;
}

async function sendWhatsApp(phone, message) {
  if (!twilio) return;
  const to = normalizePhone(phone);
  if (!to) return;
  try {
    await twilio.messages.create({ from: TWILIO_WA_FROM, to: `whatsapp:+${to}`, body: message });
  } catch(err) { console.error('WhatsApp error:', err.message); }
}

function upsertCustomer(phone, name, email, totalSpent) {
  if (!phone) return;
  const db = require('./db/database').getDb();
  db.prepare(`
    INSERT INTO customers (phone, name, email, order_count, total_spent, first_seen, last_seen)
    VALUES (?, ?, ?, 1, ?, datetime('now'), datetime('now'))
    ON CONFLICT(phone) DO UPDATE SET
      name = excluded.name,
      email = CASE WHEN excluded.email != '' THEN excluded.email ELSE customers.email END,
      last_seen = datetime('now'),
      order_count = order_count + 1,
      total_spent = total_spent + excluded.total_spent
  `).run(phone, name || '', email || '', totalSpent || 0);
}

function upsertCustomerReservation(phone, name, email) {
  if (!phone) return;
  const db = require('./db/database').getDb();
  db.prepare(`
    INSERT INTO customers (phone, name, email, order_count, reservation_count, first_seen, last_seen)
    VALUES (?, ?, ?, 0, 1, datetime('now'), datetime('now'))
    ON CONFLICT(phone) DO UPDATE SET
      name = excluded.name,
      email = CASE WHEN excluded.email != '' THEN excluded.email ELSE customers.email END,
      last_seen = datetime('now'),
      reservation_count = reservation_count + 1
  `).run(phone, name || '', email || '');
}

global.upsertCustomerReservation = upsertCustomerReservation;

function buildOrderWaMsg(order, items, total, paymentMethod) {
  const lines = items.map(i => `• ${i.name} ×${i.quantity} — ${cop(i.price * i.quantity)}`).join('\n');
  if (paymentMethod === 'door') {
    return `🛵 ¡Pedido registrado!\n\nHola *${order.customer_name}*, recibimos tu pedido *#${order.order_number}*.\n\n${lines}\n\n💰 *Total a pagar en puerta: ${cop(total)}*\n\nTe contactamos para coordinar la entrega. ¡Gracias por pedir con Mangiare! 🍕`;
  }
  return `✅ ¡Pedido confirmado!\n\nHola *${order.customer_name}*, tu pedido *#${order.order_number}* fue pagado exitosamente.\n\n${lines}\n\n💰 Total: ${cop(total)}\n\n¡Gracias por pedir con Mangiare! 🍕`;
}

// ============================
// AUTH MIDDLEWARE (inline)
// ============================
function requireAuth(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ error: 'Token requerido' });
  try {
    require('jsonwebtoken').verify(auth.split(' ')[1], process.env.JWT_SECRET || 'mangiare-secret');
    next();
  } catch { res.status(401).json({ error: 'Token inválido' }); }
}

// ============================
// POST /api/checkout — MercadoPago online payment
// ============================
app.post('/api/checkout', async (req, res) => {
  const { customer_name, customer_phone, customer_email, address, items, notes } = req.body;
  if (!customer_name || !customer_phone || !address || !items?.length) {
    return res.status(400).json({ error: 'Datos incompletos' });
  }
  const { getDb } = require('./db/database');
  const db = getDb();

  const menuMap = Object.fromEntries(db.prepare('SELECT id, name, price FROM menu_items WHERE available=1').all().map(i => [i.id, i]));
  let subtotal = 0;
  const validItems = [];
  for (const item of items) {
    const mi = menuMap[item.id];
    if (!mi) return res.status(400).json({ error: `Ítem no disponible: ${item.id}` });
    const qty = parseInt(item.quantity);
    if (qty < 1) continue;
    subtotal += mi.price * qty;
    validItems.push({ id: item.id, name: mi.name, price: mi.price, quantity: qty });
  }

  const deliveryFee = parseFloat(db.prepare("SELECT value FROM settings WHERE key='delivery_fee'").get()?.value || '5000');
  const total = subtotal + deliveryFee;

  const now = new Date();
  const order_number = `MNG-${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${String(Math.floor(Math.random()*9999)).padStart(4,'0')}`;

  const result = db.prepare(`
    INSERT INTO orders (order_number, customer_name, customer_phone, customer_email, address, items, subtotal, delivery_fee, total, notes, payment_method, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'mercadopago', 'pending')
  `).run(order_number, customer_name, customer_phone, customer_email || '', address, JSON.stringify(validItems), subtotal, deliveryFee, total, notes || '');

  const orderId = result.lastInsertRowid;
  upsertCustomer(customer_phone, customer_name, customer_email, 0);

  try {
    const preference = new Preference(mp);
    const pref = await preference.create({
      body: {
        items: [
          ...validItems.map(i => ({ id: String(i.id), title: i.name, quantity: i.quantity, unit_price: i.price, currency_id: 'COP' })),
          ...(deliveryFee > 0 ? [{ id: 'domicilio', title: 'Domicilio', quantity: 1, unit_price: deliveryFee, currency_id: 'COP' }] : [])
        ],
        payer: { name: customer_name, email: customer_email || 'cliente@mangiare.co', phone: { number: customer_phone } },
        back_urls: {
          success: `${BASE_URL}/?payment=success&order=${orderId}&order_number=${order_number}`,
          failure: `${BASE_URL}/?payment=failed`,
          pending: `${BASE_URL}/?payment=pending&order=${orderId}&order_number=${order_number}`
        },
        ...(BASE_URL.startsWith('http://localhost') ? {} : { auto_return: 'approved' }),
        external_reference: String(orderId),
        metadata: { order_number, customer_name, customer_phone, customer_email, address, items: validItems, subtotal, deliveryFee, total, notes }
      }
    });
    res.json({ init_point: pref.init_point, sandbox_init_point: pref.sandbox_init_point, order_number });
  } catch(err) {
    console.error('MP checkout error:', err);
    res.status(500).json({ error: 'Error al crear el pago' });
  }
});

// ============================
// POST /api/webhook — MercadoPago webhook
// ============================
app.post('/api/webhook', async (req, res) => {
  const { type, data } = req.body;
  if (type !== 'payment') return res.sendStatus(200);
  try {
    const payment = new Payment(mp);
    const p = await payment.get({ id: data.id });
    if (!['approved','pending','in_process'].includes(p.status)) return res.sendStatus(200);

    const { getDb } = require('./db/database');
    const { sendAndLog, orderConfirmedCustomerHtml, orderPendingCustomerHtml, restaurantOrderHtml } = require('./services/email');
    const db = getDb();
    const meta = p.metadata || {};
    const orderId = p.external_reference;
    const existing = db.prepare('SELECT * FROM orders WHERE id=?').get(orderId);

    if (p.status === 'approved') {
      db.prepare(`UPDATE orders SET status='paid', mp_payment_id=? WHERE id=? AND status NOT IN ('paid')`).run(String(p.id), orderId);
      if (existing?.status !== 'paid') {
        upsertCustomer(existing?.customer_phone || meta.customer_phone, existing?.customer_name || meta.customer_name, existing?.customer_email || meta.customer_email, existing?.total || 0);
        const items = JSON.parse(existing?.items || '[]');
        const restaurantEmail = db.prepare("SELECT value FROM settings WHERE key='restaurant_email'").get()?.value || RESTAURANT_EMAIL;
        const o = existing || {};
        await sendAndLog(db, o.customer_email, `✅ Pedido confirmado #${o.order_number} — Mangiare`, orderConfirmedCustomerHtml({ order: o, items, subtotal: o.subtotal, deliveryFee: o.delivery_fee, total: o.total }), orderId, 'customer_confirmed');
        await sendAndLog(db, restaurantEmail, `🛵 Nuevo pedido #${o.order_number} — ${cop(o.total)}`, restaurantOrderHtml({ order: o, items, subtotal: o.subtotal, deliveryFee: o.delivery_fee, total: o.total, paymentMethod: 'mercadopago' }), orderId, 'restaurant_order');
        await sendWhatsApp(o.customer_phone, buildOrderWaMsg(o, items, o.total, 'mercadopago'));
      }
    } else {
      db.prepare(`UPDATE orders SET status='mp_pending', mp_payment_id=? WHERE id=? AND status NOT IN ('paid')`).run(String(p.id), orderId);
      const already = db.prepare(`SELECT id FROM email_logs WHERE order_id=? AND type='customer_pending'`).get(String(orderId));
      if (!already && existing?.customer_email) {
        const items = JSON.parse(existing?.items || '[]');
        await sendAndLog(db, existing.customer_email, `⏳ Pedido recibido #${existing.order_number} — esperando pago`, orderPendingCustomerHtml({ order: existing, items, subtotal: existing.subtotal, deliveryFee: existing.delivery_fee, total: existing.total }), orderId, 'customer_pending');
      }
    }
    res.sendStatus(200);
  } catch(err) {
    console.error('Webhook error:', err);
    res.sendStatus(500);
  }
});

// ============================
// POST /api/confirm-payment — fallback for local dev
// ============================
app.post('/api/confirm-payment', async (req, res) => {
  const { payment_id } = req.body;
  if (!payment_id) return res.status(400).json({ error: 'payment_id requerido' });
  try {
    const payment = new Payment(mp);
    const p = await payment.get({ id: payment_id });
    const { getDb } = require('./db/database');
    const { sendAndLog, orderConfirmedCustomerHtml, restaurantOrderHtml } = require('./services/email');
    const db = getDb();
    const orderId = p.external_reference;
    const existing = db.prepare('SELECT * FROM orders WHERE id=?').get(orderId);

    if (p.status === 'approved' && existing?.status !== 'paid') {
      db.prepare(`UPDATE orders SET status='paid', mp_payment_id=? WHERE id=?`).run(String(p.id), orderId);
      upsertCustomer(existing?.customer_phone, existing?.customer_name, existing?.customer_email, existing?.total || 0);
      const items = JSON.parse(existing?.items || '[]');
      const restaurantEmail = db.prepare("SELECT value FROM settings WHERE key='restaurant_email'").get()?.value || RESTAURANT_EMAIL;
      await sendAndLog(db, existing.customer_email, `✅ Pedido confirmado #${existing.order_number} — Mangiare`, orderConfirmedCustomerHtml({ order: existing, items, subtotal: existing.subtotal, deliveryFee: existing.delivery_fee, total: existing.total }), orderId, 'customer_confirmed');
      await sendAndLog(db, restaurantEmail, `🛵 Nuevo pedido #${existing.order_number} — ${cop(existing.total)}`, restaurantOrderHtml({ order: existing, items, subtotal: existing.subtotal, deliveryFee: existing.delivery_fee, total: existing.total, paymentMethod: 'mercadopago' }), orderId, 'restaurant_order');
      await sendWhatsApp(existing.customer_phone, buildOrderWaMsg(existing, items, existing.total, 'mercadopago'));
      return res.json({ confirmed: true, order_number: existing.order_number });
    }
    res.json({ confirmed: p.status === 'approved', status: p.status });
  } catch(err) {
    console.error('confirm-payment error:', err);
    res.status(500).json({ error: 'Error verificando el pago' });
  }
});

// ============================
// POST /api/checkout-door — pago en puerta
// ============================
app.post('/api/checkout-door', async (req, res) => {
  const { customer_name, customer_phone, customer_email, address, items, notes } = req.body;
  if (!customer_name || !customer_phone || !address || !items?.length) {
    return res.status(400).json({ error: 'Datos incompletos' });
  }
  const { getDb } = require('./db/database');
  const { sendAndLog, doorOrderCustomerHtml, restaurantOrderHtml } = require('./services/email');
  const db = getDb();

  const menuMap = Object.fromEntries(db.prepare('SELECT id, name, price FROM menu_items WHERE available=1').all().map(i => [i.id, i]));
  let subtotal = 0;
  const validItems = [];
  for (const item of items) {
    const mi = menuMap[item.id];
    if (!mi) return res.status(400).json({ error: `Ítem no disponible: ${item.id}` });
    const qty = parseInt(item.quantity);
    if (qty < 1) continue;
    subtotal += mi.price * qty;
    validItems.push({ id: item.id, name: mi.name, price: mi.price, quantity: qty });
  }

  const deliveryFee = parseFloat(db.prepare("SELECT value FROM settings WHERE key='delivery_fee'").get()?.value || '5000');
  const total = subtotal + deliveryFee;
  const now = new Date();
  const order_number = `MNG-${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${String(Math.floor(Math.random()*9999)).padStart(4,'0')}`;

  const result = db.prepare(`
    INSERT INTO orders (order_number, customer_name, customer_phone, customer_email, address, items, subtotal, delivery_fee, total, notes, payment_method, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'door', 'door_pending')
  `).run(order_number, customer_name, customer_phone, customer_email || '', address, JSON.stringify(validItems), subtotal, deliveryFee, total, notes || '');

  const orderId = result.lastInsertRowid;
  upsertCustomer(customer_phone, customer_name, customer_email, total);

  const restaurantEmail = db.prepare("SELECT value FROM settings WHERE key='restaurant_email'").get()?.value || RESTAURANT_EMAIL;
  const orderObj = { id: orderId, order_number, customer_name, customer_phone, customer_email: customer_email || '', address, subtotal, delivery_fee: deliveryFee, total, notes: notes || '' };

  await sendAndLog(db, restaurantEmail, `🚪 Pedido en puerta #${order_number} — ${cop(total)}`, restaurantOrderHtml({ order: orderObj, items: validItems, subtotal, deliveryFee, total, paymentMethod: 'door' }), String(orderId), 'restaurant_door');
  if (customer_email) {
    await sendAndLog(db, customer_email, `📦 Pedido registrado #${order_number} — Mangiare`, doorOrderCustomerHtml({ order: orderObj, items: validItems, subtotal, deliveryFee, total }), String(orderId), 'customer_door');
  }
  await sendWhatsApp(customer_phone, buildOrderWaMsg(orderObj, validItems, total, 'door'));

  res.json({ ok: true, order_number });
});

// ============================
// GET /api/order-status
// ============================
app.get('/api/order-status', async (req, res) => {
  const { payment_id } = req.query;
  if (!payment_id) return res.status(400).json({ error: 'payment_id requerido' });
  try {
    const payment = new Payment(mp);
    const p = await payment.get({ id: payment_id });
    res.json({ status: p.status, order: p.external_reference });
  } catch {
    res.status(500).json({ error: 'Error consultando pago' });
  }
});

// ============================
// ADMIN ROUTES
// ============================

// Customers list
app.get('/api/admin/customers', requireAuth, (req, res) => {
  const { getDb } = require('./db/database');
  const customers = getDb().prepare('SELECT * FROM customers ORDER BY last_seen DESC').all();
  res.json({ customers });
});

// Customers export CSV
app.get('/api/admin/customers/export.csv', requireAuth, (req, res) => {
  const { getDb } = require('./db/database');
  const customers = getDb().prepare('SELECT * FROM customers ORDER BY last_seen DESC').all();
  const esc = v => `"${String(v ?? '').replace(/"/g,'""')}"`;
  const header = ['Teléfono','Nombre','Email','Pedidos','Reservas','Total (COP)','Primera vez','Última vez'];
  const rows = customers.map(c => [c.phone, c.name, c.email, c.order_count, c.reservation_count, c.total_spent, c.first_seen, c.last_seen]);
  const csv = [header, ...rows].map(r => r.map(esc).join(',')).join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="clientes-mangiare.csv"');
  res.send('﻿' + csv);
});

// Email logs
app.get('/api/admin/email-logs', requireAuth, (req, res) => {
  const { getDb } = require('./db/database');
  const logs = getDb().prepare('SELECT * FROM email_logs ORDER BY sent_at DESC LIMIT 500').all();
  res.json({ logs });
});

// Test email
app.post('/api/admin/test-email', requireAuth, async (req, res) => {
  const { getDb } = require('./db/database');
  const { sendAndLog, orderConfirmedCustomerHtml } = require('./services/email');
  const db = getDb();
  const to = req.body.email || RESTAURANT_EMAIL;
  const testOrder = { id: 0, order_number: 'TEST-0000', customer_name: 'Cliente Prueba', customer_phone: '3001234567', customer_email: to, address: 'Calle 45 # 10-23, Bogotá' };
  const testItems = [{ name: 'Pizza Margherita', quantity: 1, price: 42000 }];
  await sendAndLog(db, to, '✅ Test email — Mangiare', orderConfirmedCustomerHtml({ order: testOrder, items: testItems, subtotal: 42000, deliveryFee: 5000, total: 47000 }), '0', 'test');
  res.json({ ok: true, to });
});

// SPA fallback — serve React index.html for any non-API route
app.get('*', (req, res) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/admin')) return res.status(404).json({ error: 'Not found' });
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PORT, () => {
  console.log(`\n🍕 Mangiare corriendo en http://localhost:${PORT}`);
  console.log(`🔧 Admin panel:          http://localhost:${PORT}/admin`);
  console.log(`\n   Contraseña admin: ${process.env.ADMIN_PASSWORD || 'admin123'} (ejecuta npm run seed si es primera vez)\n`);
});
