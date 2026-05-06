const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../db/database');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { password } = req.body;
  if (!password) return res.status(400).json({ error: 'Contraseña requerida' });

  const db = getDb();
  const row = db.prepare("SELECT value FROM settings WHERE key = 'admin_password_hash'").get();
  if (!row || !row.value) {
    return res.status(500).json({ error: 'Sistema no configurado. Ejecuta: npm run seed' });
  }

  const match = await bcrypt.compare(password, row.value);
  if (!match) return res.status(401).json({ error: 'Contraseña incorrecta' });

  const token = jwt.sign(
    { role: 'admin' },
    process.env.JWT_SECRET || 'mangiare-secret',
    { expiresIn: '24h' }
  );
  res.json({ token, expiresIn: '24h' });
});

module.exports = router;
