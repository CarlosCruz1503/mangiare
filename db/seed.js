require('dotenv').config();
const bcrypt = require('bcryptjs');
const { initDatabase, getDb } = require('./database');

async function seed() {
  initDatabase();
  const db = getDb();

  // Hash admin password
  const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
  db.prepare("UPDATE settings SET value = ? WHERE key = 'admin_password_hash'").run(hash);

  // Clear existing menu data
  db.exec('DELETE FROM menu_items; DELETE FROM categories;');

  // Seed categories
  const insertCategory = db.prepare(
    'INSERT INTO categories (name, description, icon, display_order) VALUES (?, ?, ?, ?)'
  );

  const cats = [
    ['Pizzas', 'Pizzas artesanales en horno de leña con masa madre', '🍕', 1],
    ['Pastas', 'Pasta fresca hecha a mano cada día', '🍝', 2],
    ['Entradas', 'Para comenzar la experiencia', '🥗', 3],
    ['Vinos', 'Selección italiana y mundial', '🍷', 4],
    ['Bebidas', 'Refrescantes opciones sin alcohol', '🥤', 5],
    ['Postres', 'El final perfecto', '🍮', 6],
  ];

  const categoryIds = {};
  for (const [name, desc, icon, order] of cats) {
    const result = insertCategory.run(name, desc, icon, order);
    categoryIds[name] = result.lastInsertRowid;
  }

  // Seed menu items
  const insertItem = db.prepare(`
    INSERT INTO menu_items (category_id, name, description, price, image_url, featured, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const items = [
    // Pizzas
    [categoryIds['Pizzas'], 'Margherita Clásica', 'Salsa de tomate San Marzano, mozzarella fior di latte, albahaca fresca, aceite de oliva EVO', 28000, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600', 1, 1],
    [categoryIds['Pizzas'], 'Diavola', 'Salsa de tomate, mozzarella, salame piccante importado, chile calabrese, aceitunas negras', 32000, 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600', 0, 2],
    [categoryIds['Pizzas'], 'Quattro Stagioni', 'Jamón artesanal, champiñones salteados, alcachofas, aceitunas, mozzarella, salsa de tomate', 35000, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600', 0, 3],
    [categoryIds['Pizzas'], 'Burrata e Prosciutto', 'Burrata fresca importada, prosciutto di parma, rúcula, tomate cherry confitado, reducción de balsámico', 45000, 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=600', 1, 4],
    [categoryIds['Pizzas'], 'Tartufo Nero', 'Crema de trufa negra, mozzarella, champiñones porcini, parmesano reggiano, aceite de trufa', 48000, 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600', 0, 5],
    [categoryIds['Pizzas'], 'Quattro Formaggi', 'Mozzarella, gorgonzola, parmesano, pecorino romano, reducción de miel de acacia', 38000, 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=600', 0, 6],

    // Pastas
    [categoryIds['Pastas'], 'Pappardelle Ripiena con Pesto', 'Pappardelle rellena de ricotta y espinacas, pesto de albahaca fresca, parmesano reggiano, piñones tostados', 38000, 'https://images.unsplash.com/photo-1551183053-bf91798d702f?w=600', 1, 1],
    [categoryIds['Pastas'], 'Fettuccini Ragú de Morrillo', 'Fettuccini fresco, ragú de morrillo cocción lenta 8 horas, soffritto italiano, parmesano', 42000, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=600', 1, 2],
    [categoryIds['Pastas'], 'Spaghetti alle Vongole', 'Almejas frescas salteadas en vino blanco, ajo, peperoncino, perejil, aceite de oliva EVO', 45000, 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=600', 0, 3],
    [categoryIds['Pastas'], 'Gnocchi al Tartufo', 'Gnocchi de papa casero, crema de trufa negra del Piamonte, parmesano, cebollín', 40000, 'https://images.unsplash.com/photo-1590947132387-155cc02f3212?w=600', 0, 4],
    [categoryIds['Pastas'], 'Rigatoni alla Norma', 'Rigatoni, berenjenas asadas, salsa de tomate cherry, ricotta salata, albahaca', 35000, 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=600', 0, 5],

    // Entradas
    [categoryIds['Entradas'], 'Crudo de Pesca Artesanal', 'Pesca del día curada con limón y sal marina, aceite de oliva, alcaparras, microgreens, vinagreta de hierbas', 32000, 'https://images.unsplash.com/photo-1535140728325-a4d3707eee61?w=600', 1, 1],
    [categoryIds['Entradas'], 'Burrata Fresca', 'Burrata importada de Puglia, tomates cherry asados, pesto de albahaca, prosciutto crudo, aceite EVO, sal en escamas', 35000, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600', 1, 2],
    [categoryIds['Entradas'], 'Bruschetta al Pomodoro', 'Pan artesanal de masa madre tostado, tomate confitado, ajo, albahaca fresca, aceite de oliva extra virgen', 18000, 'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?w=600', 0, 3],
    [categoryIds['Entradas'], 'Tabla de Embutidos Italianos', 'Selección de salame, prosciutto, coppa, mortadella, quesos italianos, conservas artesanales y focaccia', 52000, 'https://images.unsplash.com/photo-1543352634-99a5d50ae78e?w=600', 0, 4],
    [categoryIds['Entradas'], 'Carpaccio di Manzo', 'Lomo fino marinado, rúcula, parmesano en lascas, alcaparras, limón, aceite de trufa', 38000, 'https://images.unsplash.com/photo-1544025162-d76538775a23?w=600', 0, 5],

    // Vinos
    [categoryIds['Vinos'], 'Barolo DOCG — Luigi Baudana', 'Nebbiolo 100%, Piamonte. Copa $28.000 | Botella notas de cereza, rosa y especias, taninos elegantes', 95000, 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600', 1, 1],
    [categoryIds['Vinos'], 'Chianti Classico — Rufina', 'Sangiovese, Toscana. Copa $22.000 | Botella aromas de fruta roja, cuero y especias mediterráneas', 85000, 'https://images.unsplash.com/photo-1474722883778-792e7990302f?w=600', 0, 2],
    [categoryIds['Vinos'], 'Pinot Grigio — Friuli', 'Pinot Grigio, Friuli-Venezia. Copa $20.000 | Botella fresco, mineral, con notas de pera y manzana verde', 78000, 'https://images.unsplash.com/photo-1553361371-9b22f78e8b1d?w=600', 0, 3],
    [categoryIds['Vinos'], 'Prosecco DOC — Valdobbiadene', 'Glera, Véneto. Copa $18.000 | Botella burbuja fina, aromas florales, pera y manzana, seco y fresco', 72000, 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600', 0, 4],
    [categoryIds['Vinos'], 'Amarone della Valpolicella', 'Corvina, Véneto. Copa $35.000 | Botella vino de uva pasificada, cuerpo imponente, ciruela, chocolate y especias', 145000, 'https://images.unsplash.com/photo-1568213816046-0ee1c42bd559?w=600', 0, 5],

    // Bebidas
    [categoryIds['Bebidas'], 'Agua Mineral San Pellegrino', 'Agua con gas italiana, 500ml', 8000, 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600', 0, 1],
    [categoryIds['Bebidas'], 'Limonada de Coco', 'Limón fresco, leche de coco, menta, hielo', 14000, 'https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=600', 0, 2],
    [categoryIds['Bebidas'], 'Jugo Natural del Día', 'Fruta de temporada, sin azúcar añadida', 12000, 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=600', 0, 3],
    [categoryIds['Bebidas'], 'Café Espresso', 'Blend italiano seleccionado, extracción perfecta', 5000, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600', 0, 4],
    [categoryIds['Bebidas'], 'Café Americano', 'Espresso doble con agua caliente', 6000, 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600', 0, 5],
    [categoryIds['Bebidas'], 'Té Frío Artesanal', 'Té negro, limón, jengibre, miel, hielo', 10000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600', 0, 6],

    // Postres
    [categoryIds['Postres'], 'Tiramisú Clásico', 'Receta tradicional: mascarpone, yemas, savoiardi artesanales, espresso, cacao belga en polvo', 22000, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600', 1, 1],
    [categoryIds['Postres'], 'Panna Cotta', 'Crema italiana de vainilla Bourbon, coulis de frutos rojos frescos, menta', 20000, 'https://images.unsplash.com/photo-1488477181228-c2c56981a5c0?w=600', 0, 2],
    [categoryIds['Postres'], 'Gelato del Día', 'Gelato artesanal, dos sabores a elección — consulta disponibilidad', 15000, 'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=600', 0, 3],
    [categoryIds['Postres'], 'Cannoli Siciliani', 'Canutos crujientes rellenos de ricotta dulce, pistachos, naranja confitada, chocolate negro', 18000, 'https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=600', 0, 4],
  ];

  for (const item of items) {
    insertItem.run(...item);
  }

  // Seed approved reviews
  const insertReview = db.prepare(
    'INSERT INTO reviews (customer_name, rating, comment, approved) VALUES (?, ?, ?, 1)'
  );
  const reviews = [
    ['Andrea Morales', 5, 'La mejor pizza artesanal de Bogotá, sin duda. La masa madre y el horno de leña hacen toda la diferencia. Los vinos son una selección impecable. Volveremos siempre.'],
    ['Sebastián Ruiz', 5, 'Fui con mi esposa a celebrar nuestro aniversario y fue perfecto. El fettuccini con ragú es para llorar de lo bueno. Atención muy cálida y ambiente romántico.'],
    ['Valentina Torres', 5, 'El crudo de pesca artesanal y la burrata son de otro nivel. Se nota el cuidado en cada ingrediente. Bogotá necesitaba un lugar así.'],
    ['Camilo Herrera', 4, 'Excelente relación precio-calidad. Los gnocchi al tartufo están increíbles. Solo le doy 4 porque la espera fue un poco larga un viernes, pero vale la pena.'],
    ['María José Londoño', 5, 'El chef @educhef87 sabe lo que hace. Pasta fresca, ingredientes importados de primera, carta de vinos italiana bien curada. Un pedacito de Italia en el Parkway.'],
  ];
  for (const [name, rating, comment] of reviews) {
    insertReview.run(name, rating, comment);
  }

  console.log('✅ Datos iniciales cargados correctamente');
  console.log('📧 Admin: admin | Contraseña:', process.env.ADMIN_PASSWORD || 'admin123');
  process.exit(0);
}

seed().catch(console.error);
