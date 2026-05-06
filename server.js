require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');

const { initDatabase } = require('./db/database');
const menuRoutes = require('./routes/menu');
const reservationRoutes = require('./routes/reservations');
const orderRoutes = require('./routes/orders');
const settingsRoutes = require('./routes/settings');
const authRoutes = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve landing page
app.use(express.static(path.join(__dirname, 'public')));

// Serve admin panel
app.use('/admin', express.static(path.join(__dirname, 'admin')));
app.get('/admin*', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin', 'index.html'));
});

// API
app.use('/api/menu', menuRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/auth', authRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

initDatabase();
app.listen(PORT, () => {
  console.log(`\n🍕 Mangiare corriendo en http://localhost:${PORT}`);
  console.log(`🔧 Admin panel:          http://localhost:${PORT}/admin`);
  console.log(`\n   Contraseña admin: ${process.env.ADMIN_PASSWORD || 'admin123'} (ejecuta npm run seed si es primera vez)\n`);
});
