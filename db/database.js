const Database = require('better-sqlite3');
const path = require('path');
require('dotenv').config();

const DB_PATH = process.env.DB_PATH || './mangiare.db';
let db;

function getDb() {
  if (!db) {
    db = new Database(path.resolve(DB_PATH));
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initDatabase() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      icon TEXT DEFAULT '🍽️',
      display_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      image_url TEXT,
      available INTEGER DEFAULT 1,
      featured INTEGER DEFAULT 0,
      allergens TEXT,
      display_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      guests INTEGER NOT NULL,
      notes TEXT,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT,
      address TEXT NOT NULL,
      lat REAL,
      lng REAL,
      distance_km REAL,
      items TEXT NOT NULL,
      subtotal REAL NOT NULL,
      delivery_fee REAL DEFAULT 5000,
      total REAL NOT NULL,
      notes TEXT,
      payment_method TEXT DEFAULT 'cash',
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      approved INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      phone TEXT PRIMARY KEY,
      name TEXT DEFAULT '',
      email TEXT DEFAULT '',
      order_count INTEGER DEFAULT 0,
      reservation_count INTEGER DEFAULT 0,
      total_spent REAL DEFAULT 0,
      first_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS email_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT DEFAULT '',
      recipient TEXT NOT NULL,
      subject TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'sent',
      error TEXT DEFAULT '',
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Insert default settings if not exist
  const defaultSettings = [
    ['restaurant_name', process.env.RESTAURANT_NAME || 'Mangiare Pizzeria y Enoteca'],
    ['restaurant_email', process.env.RESTAURANT_EMAIL || 'info@mangiare.co'],
    ['restaurant_phone', process.env.RESTAURANT_WHATSAPP || '573001234567'],
    ['restaurant_whatsapp', process.env.RESTAURANT_WHATSAPP || '573001234567'],
    ['restaurant_address', 'Avenida Carrera 24 #39b-52, Parkway, Bogotá'],
    ['restaurant_lat', process.env.RESTAURANT_LAT || '4.6490'],
    ['restaurant_lng', process.env.RESTAURANT_LNG || '-74.0893'],
    ['delivery_radius_km', process.env.DEFAULT_DELIVERY_RADIUS_KM || '10'],
    ['delivery_fee', process.env.DEFAULT_DELIVERY_FEE || '5000'],
    ['delivery_enabled', '1'],
    ['reservations_enabled', '1'],
    ['admin_password_hash', ''],
    ['hours_monday', '17:00-21:00'],
    ['hours_tuesday', '12:00-21:00'],
    ['hours_wednesday', '12:00-21:00'],
    ['hours_thursday', '12:00-21:00'],
    ['hours_friday', '12:00-22:00'],
    ['hours_saturday', '12:00-22:00'],
    ['hours_sunday', 'cerrado'],
    ['instagram', 'mangiarepizzeriaenoteca'],
    ['facebook', ''],
    ['hero_tagline', 'Pizza artesanal & Enoteca en el Parkway'],
    ['about_text', 'Somos una pizzería artesanal y enoteca ubicada en el corazón del Parkway bogotano. Nuestras pizzas se hornean en horno de leña con masa madre de fermentación lenta, y nuestra carta de vinos celebra lo mejor de Italia y el mundo.'],
    ['min_order_amount', '25000'],
  ];

  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
  );
  for (const [key, value] of defaultSettings) {
    insertSetting.run(key, value);
  }

  // Migrations — safe to run multiple times
  try { db.exec(`ALTER TABLE orders ADD COLUMN payment_method TEXT DEFAULT 'cash'`); } catch(_) {}
  try { db.exec(`ALTER TABLE orders ADD COLUMN mp_payment_id TEXT DEFAULT ''`); } catch(_) {}

  console.log('✅ Base de datos inicializada correctamente');
  return db;
}

module.exports = { getDb, initDatabase };
