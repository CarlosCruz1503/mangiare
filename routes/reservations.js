const express = require('express');
const { getDb } = require('../db/database');
const auth = require('../middleware/auth');
const { sendReservationEmail, sendReservationConfirmation } = require('../services/email');
const { buildReservationWhatsApp } = require('../services/notifications');

const router = express.Router();

// Public: create reservation
router.post('/', async (req, res) => {
  const { name, email, phone, date, time, guests, notes } = req.body;
  if (!name || !phone || !date || !time || !guests) {
    return res.status(400).json({ error: 'Campos requeridos: nombre, teléfono, fecha, hora, personas' });
  }

  const db = getDb();

  // Validate restaurant is open on that day
  const dayOfWeek = new Date(date).getDay(); // 0=Sun, 1=Mon...
  const dayKeys = ['hours_sunday', 'hours_monday', 'hours_tuesday', 'hours_wednesday', 'hours_thursday', 'hours_friday', 'hours_saturday'];
  const hoursRow = db.prepare(`SELECT value FROM settings WHERE key = '${dayKeys[dayOfWeek]}'`).get();
  if (hoursRow && hoursRow.value === 'cerrado') {
    return res.status(400).json({ error: 'El restaurante está cerrado ese día.' });
  }

  const result = db.prepare(
    'INSERT INTO reservations (name, email, phone, date, time, guests, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(name, email || '', phone, date, time, parseInt(guests), notes || '', 'pending');

  const reservation = { id: result.lastInsertRowid, name, email, phone, date, time, guests, notes };
  const restaurantEmail = db.prepare("SELECT value FROM settings WHERE key='restaurant_email'").get()?.value;
  const whatsapp = db.prepare("SELECT value FROM settings WHERE key='restaurant_whatsapp'").get()?.value;

  // Fire-and-forget notifications
  sendReservationEmail({ reservation, restaurantEmail }).catch(() => {});
  sendReservationConfirmation({ reservation }).catch(() => {});

  const whatsappLink = buildReservationWhatsApp({ whatsapp, reservation });
  res.json({ id: reservation.id, whatsappLink, message: '¡Reserva recibida! Te confirmaremos pronto.' });
});

// Admin: list reservations
router.get('/', auth, (req, res) => {
  const db = getDb();
  const { date, status } = req.query;
  let query = 'SELECT * FROM reservations WHERE 1=1';
  const params = [];
  if (date) { query += ' AND date = ?'; params.push(date); }
  if (status) { query += ' AND status = ?'; params.push(status); }
  query += ' ORDER BY date DESC, time ASC';
  res.json(db.prepare(query).all(...params));
});

// Admin: update reservation status
router.put('/:id', auth, (req, res) => {
  const { status, notes } = req.body;
  const valid = ['pending', 'confirmed', 'cancelled', 'completed'];
  if (!valid.includes(status)) return res.status(400).json({ error: 'Estado inválido' });
  const db = getDb();
  db.prepare('UPDATE reservations SET status=? WHERE id=?').run(status, req.params.id);
  res.json({ ok: true });
});

// Admin: delete reservation
router.delete('/:id', auth, (req, res) => {
  getDb().prepare('DELETE FROM reservations WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// Admin: stats
router.get('/stats/today', auth, (req, res) => {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];
  const count = db.prepare("SELECT COUNT(*) as count FROM reservations WHERE date=? AND status != 'cancelled'").get(today);
  const guests = db.prepare("SELECT SUM(guests) as total FROM reservations WHERE date=? AND status != 'cancelled'").get(today);
  res.json({ reservations: count.count, guests: guests.total || 0 });
});

module.exports = router;
