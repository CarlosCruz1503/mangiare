/* Mangiare — Landing Page JS */

const API = '';
let settings = {};
let fullMenu = [];
let cart = {};
let deliveryFee = 5000;
let validatedLat = null;
let validatedLng = null;
let locationMap = null;
let addressMarker = null;
let reviewCurrentIndex = 0;
let reviews = [];

// ============================
// INIT
// ============================
document.addEventListener('DOMContentLoaded', async () => {
  initNavbar();
  initGuestsPicker();
  initReservationForm();
  initStarRating();
  initReviewForm();
  setMinDate();
  await loadSettings();
  await Promise.all([loadMenu(), loadReviews()]);
  initLocationMap();
  initDeliveryFlow();
  initCarousel();
});

// ============================
// NAVBAR
// ============================
function initNavbar() {
  const nav = document.getElementById('navbar');
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');

  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 50);
  });
  toggle.addEventListener('click', () => links.classList.toggle('open'));
  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => links.classList.remove('open'));
  });
}

function setMinDate() {
  const today = new Date().toISOString().split('T')[0];
  const el = document.getElementById('res-date');
  if (el) el.min = today;
}

// ============================
// SETTINGS
// ============================
async function loadSettings() {
  try {
    const res = await fetch(`${API}/api/settings/public`);
    settings = await res.json();

    if (settings.hero_tagline) {
      document.getElementById('heroTagline').textContent = settings.hero_tagline;
    }
    if (settings.about_text) {
      document.getElementById('aboutText').textContent = settings.about_text;
    }
    if (settings.delivery_radius_km) {
      document.getElementById('deliveryRadius').textContent = settings.delivery_radius_km;
    }
    if (settings.delivery_fee) {
      deliveryFee = parseFloat(settings.delivery_fee);
      const el = document.getElementById('cartDeliveryFee');
      if (el) el.textContent = `$${deliveryFee.toLocaleString('es-CO')}`;
    }
    if (settings.restaurant_whatsapp) {
      const wn = settings.restaurant_whatsapp;
      document.getElementById('floatingWa').href = `https://wa.me/${wn}`;
      document.getElementById('waReserveBtn').href = `https://wa.me/${wn}?text=${encodeURIComponent('Hola, quisiera hacer una reserva en Mangiare')}`;
      document.getElementById('contactWhatsApp').href = `https://wa.me/${wn}`;
      document.getElementById('footerWa').href = `https://wa.me/${wn}`;
    }
    updateHoursDisplay();
  } catch (e) {
    console.warn('No se pudieron cargar ajustes:', e);
  }
}

function updateHoursDisplay() {
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayLabels = { sunday: 'Domingo', monday: 'Lunes', tuesday: 'Martes', wednesday: 'Miércoles', thursday: 'Jueves', friday: 'Viernes', saturday: 'Sábado' };
  const table = document.getElementById('hoursTable');
  if (!table || !settings.hours_monday) return;
  const groups = [
    { label: 'Lunes', key: 'hours_monday' },
    { label: 'Martes – Jueves', keys: ['hours_tuesday', 'hours_wednesday', 'hours_thursday'] },
    { label: 'Viernes – Sábado', keys: ['hours_friday', 'hours_saturday'] },
    { label: 'Domingo', key: 'hours_sunday' },
  ];
  table.innerHTML = groups.map(g => {
    const val = g.key ? (settings[g.key] || '') : (settings[g.keys?.[0]] || '');
    const isClosed = !val || val === 'cerrado';
    return `<div class="hours-row ${isClosed ? 'closed' : ''}"><span>${g.label}</span><span>${isClosed ? 'Cerrado' : formatHours(val)}</span></div>`;
  }).join('');
}

function formatHours(val) {
  if (!val || val === 'cerrado') return 'Cerrado';
  const [open, close] = val.split('-');
  return `${formatTime(open)} – ${formatTime(close)}`;
}

function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 || 12;
  return m === 0 ? `${h12}:00${ampm}` : `${h12}:${String(m).padStart(2,'0')}${ampm}`;
}

// ============================
// MENU
// ============================
async function loadMenu() {
  try {
    const res = await fetch(`${API}/api/menu`);
    fullMenu = await res.json();
    renderMenuTabs();
    renderOrderMenu();
  } catch (e) {
    document.getElementById('menuContent').innerHTML = '<p style="text-align:center;color:#999;padding:48px">No se pudo cargar la carta.</p>';
  }
}

function renderMenuTabs() {
  const tabs = document.getElementById('menuTabs');
  const content = document.getElementById('menuContent');
  tabs.innerHTML = '';
  content.innerHTML = '';

  fullMenu.forEach((cat, i) => {
    const tab = document.createElement('button');
    tab.className = `menu-tab${i === 0 ? ' active' : ''}`;
    tab.textContent = `${cat.icon} ${cat.name}`;
    tab.setAttribute('role', 'tab');
    tab.addEventListener('click', () => {
      tabs.querySelectorAll('.menu-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      content.querySelectorAll('.menu-category').forEach(c => c.classList.remove('active'));
      document.getElementById(`cat-${cat.id}`).classList.add('active');
    });
    tabs.appendChild(tab);

    const div = document.createElement('div');
    div.className = `menu-category${i === 0 ? ' active' : ''}`;
    div.id = `cat-${cat.id}`;
    div.innerHTML = `
      <div class="menu-items-grid">
        ${cat.items.map(item => `
          <div class="menu-card">
            ${item.image_url ? `<div class="menu-card-img"><img src="${item.image_url}" alt="${item.name}" loading="lazy"></div>` : ''}
            <div class="menu-card-body">
              ${item.featured ? '<span class="menu-card-badge">⭐ Destacado</span>' : ''}
              <div class="menu-card-header">
                <span class="menu-card-name">${item.name}</span>
                <span class="menu-card-price">$${item.price.toLocaleString('es-CO')}</span>
              </div>
              <p class="menu-card-desc">${item.description || ''}</p>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    content.appendChild(div);
  });
}

// ============================
// ORDER MENU (delivery)
// ============================
function renderOrderMenu() {
  const container = document.getElementById('orderMenu');
  if (!container || !fullMenu.length) return;
  container.innerHTML = '';

  fullMenu.forEach(cat => {
    if (!cat.items.length) return;
    const title = document.createElement('div');
    title.className = 'order-cat-title';
    title.textContent = `${cat.icon} ${cat.name}`;
    container.appendChild(title);

    cat.items.forEach(item => {
      const el = document.createElement('div');
      el.className = 'order-item';
      el.innerHTML = `
        ${item.image_url ? `<img class="order-item-img" src="${item.image_url}" alt="${item.name}" loading="lazy">` : ''}
        <div class="order-item-info">
          <div class="order-item-name">${item.name}</div>
          <div class="order-item-price">$${item.price.toLocaleString('es-CO')}</div>
        </div>
        <div class="qty-control">
          <button class="qty-btn" data-id="${item.id}" data-action="minus">−</button>
          <span class="qty-val" id="qty-${item.id}">0</span>
          <button class="qty-btn" data-id="${item.id}" data-action="plus">+</button>
        </div>
      `;
      container.appendChild(el);
    });
  });

  container.addEventListener('click', e => {
    const btn = e.target.closest('.qty-btn');
    if (!btn) return;
    const id = parseInt(btn.dataset.id);
    const action = btn.dataset.action;
    updateQty(id, action);
  });
}

function updateQty(id, action) {
  if (!cart[id]) cart[id] = 0;
  if (action === 'plus') cart[id]++;
  if (action === 'minus') cart[id] = Math.max(0, cart[id] - 1);
  document.getElementById(`qty-${id}`)?.textContent !== undefined &&
    (document.getElementById(`qty-${id}`).textContent = cart[id]);
  updateCartSummary();
}

function updateCartSummary() {
  const hasItems = Object.values(cart).some(q => q > 0);
  const summary = document.getElementById('cartSummary');
  if (!summary) return;
  summary.style.display = hasItems ? 'block' : 'none';

  let subtotal = 0;
  const itemsList = [];
  fullMenu.forEach(cat => {
    cat.items.forEach(item => {
      const qty = cart[item.id] || 0;
      if (qty > 0) {
        subtotal += item.price * qty;
        itemsList.push({ id: item.id, name: item.name, price: item.price, quantity: qty });
      }
    });
  });

  const cartItemsEl = document.getElementById('cartItems');
  cartItemsEl.innerHTML = itemsList.map(i =>
    `<div class="cart-item"><span class="cart-item-name">${i.name} ×${i.quantity}</span><span class="cart-item-sub">$${(i.price * i.quantity).toLocaleString('es-CO')}</span></div>`
  ).join('');
  document.getElementById('cartSubtotal').textContent = `$${subtotal.toLocaleString('es-CO')}`;
  document.getElementById('cartTotal').textContent = `$${(subtotal + deliveryFee).toLocaleString('es-CO')}`;
}

function getCartItems() {
  const items = [];
  fullMenu.forEach(cat => {
    cat.items.forEach(item => {
      const qty = cart[item.id] || 0;
      if (qty > 0) items.push({ id: item.id, name: item.name, price: item.price, quantity: qty });
    });
  });
  return items;
}

// ============================
// DELIVERY FLOW
// ============================
function initDeliveryFlow() {
  document.getElementById('goToCheckout')?.addEventListener('click', () => {
    if (!getCartItems().length) return;
    showStep('stepAddress');
  });
  document.getElementById('backToCart')?.addEventListener('click', () => showStep('stepCart'));
  document.getElementById('backToAddress')?.addEventListener('click', () => showStep('stepAddress'));
  document.getElementById('goToDetails')?.addEventListener('click', () => {
    if (!validatedLat) return;
    fillOrderReview();
    showStep('stepDetails');
  });
  document.getElementById('validateAddressBtn')?.addEventListener('click', validateAddress);
  document.getElementById('newOrderBtn')?.addEventListener('click', resetOrder);
}

function showStep(id) {
  document.querySelectorAll('.order-step').forEach(s => { s.style.display = 'none'; s.classList.remove('active'); });
  const el = document.getElementById(id);
  if (el) { el.style.display = 'block'; el.classList.add('active'); }
}

async function validateAddress() {
  const address = document.getElementById('deliveryAddress').value.trim();
  if (!address) return;
  const btn = document.getElementById('validateAddressBtn');
  const resultEl = document.getElementById('addressResult');
  const goBtn = document.getElementById('goToDetails');
  const mapEl = document.getElementById('addressMap');

  btn.textContent = 'Verificando...';
  btn.disabled = true;
  resultEl.style.display = 'none';
  goBtn.style.display = 'none';

  try {
    const geocodeRes = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address + ', Bogotá, Colombia')}&format=json&limit=1`,
      { headers: { 'Accept-Language': 'es' } }
    );
    const geocodeData = await geocodeRes.json();

    if (!geocodeData.length) {
      showAddressResult(resultEl, false, 'No se encontró la dirección. Intenta ser más específico.');
      return;
    }

    const { lat, lon } = geocodeData[0];
    const validateRes = await fetch(`${API}/api/orders/validate-address`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat: parseFloat(lat), lng: parseFloat(lon) }),
    });
    const data = await validateRes.json();

    if (data.inRange) {
      validatedLat = parseFloat(lat);
      validatedLng = parseFloat(lon);
      showAddressResult(resultEl, true, `✓ Dirección en zona de cobertura (${data.distance} km del restaurante)`);
      goBtn.style.display = 'inline-flex';
      showAddressMap(parseFloat(lat), parseFloat(lon), mapEl);
    } else {
      showAddressResult(resultEl, false, `⚠ Tu dirección está a ${data.distance} km. El radio máximo es ${data.maxRadius} km.`);
      validatedLat = null;
    }
  } catch (e) {
    showAddressResult(resultEl, false, 'Error al verificar la dirección. Por favor intenta de nuevo.');
  } finally {
    btn.textContent = 'Verificar dirección';
    btn.disabled = false;
  }
}

function showAddressResult(el, success, msg) {
  el.className = `address-result ${success ? 'in-range' : 'out-range'}`;
  el.textContent = msg;
  el.style.display = 'block';
}

function showAddressMap(lat, lng, container) {
  container.style.display = 'block';
  if (!container._map) {
    const map = L.map(container).setView([lat, lng], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
    }).addTo(map);
    const resLat = parseFloat(settings.restaurant_lat || '4.6490');
    const resLng = parseFloat(settings.restaurant_lng || '-74.0893');
    L.circle([resLat, resLng], {
      color: '#722F37', fillColor: '#722F37', fillOpacity: 0.1,
      radius: parseFloat(settings.delivery_radius_km || '10') * 1000,
    }).addTo(map);
    L.marker([resLat, resLng], {
      icon: L.divIcon({ html: '🍕', className: 'emoji-icon', iconSize: [28,28] }),
    }).addTo(map).bindPopup('Mangiare');
    const marker = L.marker([lat, lng]).addTo(map).bindPopup('Tu dirección');
    container._map = map;
    container._marker = marker;
  } else {
    container._marker.setLatLng([lat, lng]);
    container._map.setView([lat, lng], 14);
  }
}

function fillOrderReview() {
  const items = getCartItems();
  let subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const reviewEl = document.getElementById('orderReviewItems');
  reviewEl.innerHTML = items.map(i =>
    `<div class="order-review-item"><span>${i.name} ×${i.quantity}</span><span>$${(i.price * i.quantity).toLocaleString('es-CO')}</span></div>`
  ).join('');
  document.getElementById('reviewSubtotal').textContent = `$${subtotal.toLocaleString('es-CO')}`;
  document.getElementById('reviewDeliveryFee').textContent = `$${deliveryFee.toLocaleString('es-CO')}`;
  document.getElementById('reviewTotal').textContent = `$${(subtotal + deliveryFee).toLocaleString('es-CO')}`;
}

document.getElementById('orderForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const btn = document.getElementById('orderSubmit');
  const feedback = document.getElementById('orderFeedback');
  const data = Object.fromEntries(new FormData(form));
  data.address = document.getElementById('deliveryAddress').value;
  data.items = getCartItems();
  if (validatedLat) { data.lat = validatedLat; data.lng = validatedLng; }

  btn.textContent = 'Enviando pedido...';
  btn.disabled = true;
  feedback.style.display = 'none';

  try {
    const res = await fetch(`${API}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Error al procesar el pedido');

    document.getElementById('successOrderNumber').textContent = result.order_number;
    if (result.whatsappLink) {
      document.getElementById('successWhatsApp').href = result.whatsappLink;
    }
    showStep('stepSuccess');
    document.getElementById('stepSuccess').style.display = 'block';
  } catch (err) {
    feedback.className = 'form-feedback error';
    feedback.textContent = err.message;
    feedback.style.display = 'block';
  } finally {
    btn.textContent = 'Hacer pedido';
    btn.disabled = false;
  }
});

function resetOrder() {
  cart = {};
  validatedLat = null;
  validatedLng = null;
  document.getElementById('cartItems').innerHTML = '';
  document.getElementById('cartSummary').style.display = 'none';
  document.querySelectorAll('.qty-val').forEach(el => el.textContent = '0');
  document.getElementById('deliveryAddress').value = '';
  document.getElementById('addressResult').style.display = 'none';
  document.getElementById('goToDetails').style.display = 'none';
  document.getElementById('orderFeedback').style.display = 'none';
  document.getElementById('orderForm')?.reset();
  showStep('stepCart');
}

// ============================
// LOCATION MAP
// ============================
function initLocationMap() {
  const container = document.getElementById('locationMap');
  if (!container) return;
  const lat = parseFloat(settings.restaurant_lat || '4.6490');
  const lng = parseFloat(settings.restaurant_lng || '-74.0893');
  const map = L.map(container).setView([lat, lng], 16);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
  }).addTo(map);
  L.marker([lat, lng], {
    icon: L.divIcon({ html: '<div style="background:#722F37;color:white;border-radius:50%;width:36px;height:36px;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 2px 8px rgba(0,0,0,0.3)">🍕</div>', iconSize: [36,36], iconAnchor: [18,36] }),
  }).addTo(map).bindPopup('<strong>Mangiare</strong><br>Av. Carrera 24 #39b-52<br>Parkway, Bogotá').openPopup();
}

// ============================
// RESERVATION FORM
// ============================
function initGuestsPicker() {
  let count = 2;
  document.getElementById('guestsDown')?.addEventListener('click', () => {
    if (count > 1) { count--; update(); }
  });
  document.getElementById('guestsUp')?.addEventListener('click', () => {
    if (count < 20) { count++; update(); }
  });
  function update() {
    document.getElementById('guestsCount').textContent = count;
    document.getElementById('guestsInput').value = count;
  }
}

function initReservationForm() {
  document.getElementById('reservationForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = document.getElementById('reservationSubmit');
    const feedback = document.getElementById('reservationFeedback');
    const data = Object.fromEntries(new FormData(form));

    btn.textContent = 'Enviando...';
    btn.disabled = true;
    feedback.style.display = 'none';

    try {
      const res = await fetch(`${API}/api/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Error al enviar la reserva');

      feedback.className = 'form-feedback success';
      feedback.innerHTML = `¡Reserva recibida! ${result.whatsappLink ? `<a href="${result.whatsappLink}" target="_blank" style="color:#166534;font-weight:bold;">Confirmar por WhatsApp →</a>` : ''}`;
      feedback.style.display = 'block';
      form.reset();
      document.getElementById('guestsCount').textContent = '2';
      document.getElementById('guestsInput').value = '2';
    } catch (err) {
      feedback.className = 'form-feedback error';
      feedback.textContent = err.message;
      feedback.style.display = 'block';
    } finally {
      btn.textContent = 'Confirmar reserva';
      btn.disabled = false;
    }
  });
}

// ============================
// REVIEWS
// ============================
async function loadReviews() {
  try {
    const res = await fetch(`${API}/api/settings/reviews`);
    reviews = await res.json();
    renderReviews();
  } catch (e) {
    document.getElementById('reviewsTrack').innerHTML = '<p style="color:#999;padding:24px">No hay reseñas disponibles.</p>';
  }
}

function renderReviews() {
  const track = document.getElementById('reviewsTrack');
  track.innerHTML = reviews.map(r => `
    <div class="review-card">
      <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
      <p class="review-text">"${r.comment}"</p>
      <span class="review-author">— ${r.customer_name}</span>
    </div>
  `).join('');
  buildDots();
}

function buildDots() {
  const dots = document.getElementById('reviewDots');
  if (!dots || !reviews.length) return;
  const total = Math.ceil(reviews.length / 3);
  dots.innerHTML = Array.from({ length: total }, (_, i) =>
    `<div class="carousel-dot ${i === 0 ? 'active' : ''}" data-i="${i}"></div>`
  ).join('');
}

function initCarousel() {
  document.getElementById('prevReview')?.addEventListener('click', () => moveCarousel(-1));
  document.getElementById('nextReview')?.addEventListener('click', () => moveCarousel(1));
}

function moveCarousel(dir) {
  const track = document.getElementById('reviewsTrack');
  const cards = track.querySelectorAll('.review-card');
  if (!cards.length) return;
  const perPage = window.innerWidth < 768 ? 1 : window.innerWidth < 1024 ? 2 : 3;
  const maxIndex = Math.ceil(cards.length / perPage) - 1;
  reviewCurrentIndex = Math.max(0, Math.min(maxIndex, reviewCurrentIndex + dir));
  const cardWidth = cards[0].offsetWidth + 24;
  track.style.transform = `translateX(-${reviewCurrentIndex * perPage * cardWidth}px)`;
  document.querySelectorAll('.carousel-dot').forEach((d, i) => {
    d.classList.toggle('active', i === reviewCurrentIndex);
  });
}

// ============================
// STAR RATING
// ============================
function initStarRating() {
  const stars = document.querySelectorAll('#starRating span');
  stars.forEach(star => {
    star.addEventListener('click', () => {
      const val = parseInt(star.dataset.val);
      document.getElementById('ratingInput').value = val;
      stars.forEach((s, i) => s.classList.toggle('active', i < val));
    });
    star.addEventListener('mouseenter', () => {
      const val = parseInt(star.dataset.val);
      stars.forEach((s, i) => s.classList.toggle('active', i < val));
    });
  });
  document.getElementById('starRating')?.addEventListener('mouseleave', () => {
    const val = parseInt(document.getElementById('ratingInput').value);
    stars.forEach((s, i) => s.classList.toggle('active', i < val));
  });
  // Set initial 5 stars
  stars.forEach(s => s.classList.add('active'));
}

function initReviewForm() {
  document.getElementById('writeReviewBtn')?.addEventListener('click', () => {
    const wrap = document.getElementById('reviewFormWrap');
    wrap.style.display = wrap.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('reviewForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    data.rating = parseInt(document.getElementById('ratingInput').value);
    try {
      const res = await fetch(`${API}/api/settings/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      e.target.reset();
      document.getElementById('reviewFormWrap').style.display = 'none';
      alert(result.message || '¡Gracias por tu reseña!');
    } catch (err) {
      alert(err.message || 'Error al enviar la reseña');
    }
  });
}
