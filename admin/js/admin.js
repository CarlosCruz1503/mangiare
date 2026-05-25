/* Mangiare Admin Panel */

const API = '/api';
let token = localStorage.getItem('mangiare_token');
let currentPage = 'dashboard';

// ============================
// INIT
// ============================
document.addEventListener('DOMContentLoaded', () => {
  if (token) showApp();
  else showLogin();

  document.getElementById('loginForm').addEventListener('submit', handleLogin);
  document.getElementById('logoutBtn').addEventListener('click', logout);
  document.getElementById('sidebarToggle')?.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  document.querySelectorAll('[data-page]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(el.dataset.page);
    });
  });

  updateClock();
  setInterval(updateClock, 60000);
});

function updateClock() {
  const el = document.getElementById('topbarTime');
  if (el) el.textContent = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
}

// ============================
// AUTH
// ============================
async function handleLogin(e) {
  e.preventDefault();
  const password = document.getElementById('loginPassword').value;
  const btn = document.getElementById('loginBtn');
  const err = document.getElementById('loginError');
  btn.textContent = 'Ingresando...';
  btn.disabled = true;
  err.style.display = 'none';

  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error al ingresar');
    token = data.token;
    localStorage.setItem('mangiare_token', token);
    showApp();
  } catch (ex) {
    err.textContent = ex.message;
    err.style.display = 'block';
  } finally {
    btn.textContent = 'Ingresar';
    btn.disabled = false;
  }
}

function logout() {
  token = null;
  localStorage.removeItem('mangiare_token');
  document.getElementById('app').style.display = 'none';
  document.getElementById('loginScreen').style.display = 'flex';
}

function showLogin() {
  document.getElementById('loginScreen').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
}

function showApp() {
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  navigateTo('dashboard');
  loadBadges();
}

function authHeaders() {
  return { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
}

async function apiFetch(url, opts = {}) {
  const res = await fetch(`${API}${url}`, { ...opts, headers: { ...authHeaders(), ...(opts.headers || {}) } });
  if (res.status === 401) { logout(); throw new Error('Sesión expirada'); }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error del servidor');
  return data;
}

// ============================
// NAVIGATION
// ============================
function navigateTo(page) {
  currentPage = page;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const pageEl = document.getElementById(`page${capitalize(page)}`);
  if (pageEl) pageEl.classList.add('active');
  document.querySelector(`[data-page="${page}"]`)?.classList.add('active');
  document.getElementById('pageTitle').textContent = pageTitles[page] || page;
  document.getElementById('sidebar').classList.remove('open');
  loadPageData(page);
}

const pageTitles = {
  dashboard: 'Dashboard', reservations: 'Reservas', orders: 'Pedidos',
  menu: 'Gestión de Carta', reviews: 'Reseñas', customers: 'Clientes', emails: 'Emails', settings: 'Configuración',
};

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function loadPageData(page) {
  switch (page) {
    case 'dashboard': loadDashboard(); break;
    case 'reservations': loadReservations(); break;
    case 'orders': loadOrders(); break;
    case 'menu': loadMenuAdmin(); break;
    case 'reviews': loadReviewsAdmin(); break;
    case 'customers': loadCustomers(); break;
    case 'emails': loadEmailLogs(); break;
    case 'settings': loadSettings(); break;
  }
}

// ============================
// BADGES
// ============================
async function loadBadges() {
  try {
    const [resStats, ordStats] = await Promise.all([
      apiFetch('/reservations/stats/today'),
      apiFetch('/orders/stats/today'),
    ]);
    const resBadge = document.getElementById('badgeReservations');
    const ordBadge = document.getElementById('badgeOrders');
    if (resBadge) { resBadge.textContent = resStats.reservations; resBadge.style.display = resStats.reservations > 0 ? 'inline-block' : 'none'; }
    if (ordBadge) { ordBadge.textContent = ordStats.count; ordBadge.style.display = ordStats.count > 0 ? 'inline-block' : 'none'; }
  } catch {}
}

// ============================
// DASHBOARD
// ============================
async function loadDashboard() {
  try {
    const [resStats, ordStats, reservations, orders] = await Promise.all([
      apiFetch('/reservations/stats/today'),
      apiFetch('/orders/stats/today'),
      apiFetch('/reservations?status=pending'),
      apiFetch('/orders?status=pending'),
    ]);
    document.getElementById('statReservationsToday').textContent = resStats.reservations;
    document.getElementById('statGuestsToday').textContent = resStats.guests;
    document.getElementById('statOrdersToday').textContent = ordStats.count;
    document.getElementById('statRevenueToday').textContent = `$${(ordStats.revenue || 0).toLocaleString('es-CO')}`;

    const dashRes = document.getElementById('dashReservations');
    dashRes.innerHTML = reservations.slice(0, 5).map(r => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 24px;border-bottom:1px solid var(--gray-100);">
        <div><strong>${r.name}</strong><div style="font-size:0.78rem;color:var(--gray-400)">${r.date} ${r.time} · ${r.guests} personas</div></div>
        <span class="status status-${r.status}">${statusLabel(r.status)}</span>
      </div>
    `).join('') || '<div class="loading-row">No hay reservas pendientes</div>';

    const dashOrd = document.getElementById('dashOrders');
    dashOrd.innerHTML = orders.slice(0, 5).map(o => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 24px;border-bottom:1px solid var(--gray-100);">
        <div><strong>#${o.order_number}</strong><div style="font-size:0.78rem;color:var(--gray-400)">${o.customer_name} · ${o.address.substring(0, 35)}...</div></div>
        <span style="font-weight:700;color:var(--wine)">$${o.total.toLocaleString('es-CO')}</span>
      </div>
    `).join('') || '<div class="loading-row">No hay pedidos pendientes</div>';
  } catch (e) { console.error(e); }
}

// ============================
// RESERVATIONS
// ============================
async function loadReservations(date, status) {
  const tbody = document.getElementById('reservationsBody');
  tbody.innerHTML = '<tr><td colspan="8" class="table-empty">Cargando...</td></tr>';
  document.getElementById('filterResBtn').onclick = () => loadReservations(
    document.getElementById('filterResDate').value,
    document.getElementById('filterResStatus').value,
  );
  try {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (status) params.set('status', status);
    const data = await apiFetch(`/reservations?${params}`);
    tbody.innerHTML = data.length ? data.map(r => `
      <tr>
        <td>#${r.id}</td>
        <td><strong>${r.name}</strong>${r.notes ? `<div style="font-size:0.75rem;color:var(--gray-400)">${r.notes}</div>` : ''}</td>
        <td>${r.phone}</td>
        <td>${r.date}</td>
        <td>${r.time}</td>
        <td>${r.guests}</td>
        <td><span class="status status-${r.status}">${statusLabel(r.status)}</span></td>
        <td class="actions-cell">
          ${r.status === 'pending' ? `<button class="btn-success btn-sm" onclick="updateReservation(${r.id},'confirmed')">Confirmar</button>` : ''}
          ${['pending','confirmed'].includes(r.status) ? `<button class="btn-danger btn-sm" onclick="updateReservation(${r.id},'cancelled')">Cancelar</button>` : ''}
          ${r.status === 'confirmed' ? `<button class="btn-secondary btn-sm" onclick="updateReservation(${r.id},'completed')">Completada</button>` : ''}
        </td>
      </tr>
    `).join('') : '<tr><td colspan="8" class="table-empty">No hay reservas</td></tr>';
  } catch (e) { tbody.innerHTML = `<tr><td colspan="8" class="table-empty">Error: ${e.message}</td></tr>`; }
}

async function updateReservation(id, status) {
  try {
    const result = await apiFetch(`/reservations/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
    showToast('Reserva actualizada', 'success');
    loadReservations();
    loadBadges();

    if (result.whatsappLink) {
      const isConfirmed = status === 'confirmed';
      openModal(isConfirmed ? '✅ Reserva confirmada' : '❌ Reserva cancelada', `
        <div style="text-align:center; padding: 8px 0;">
          <div style="font-size:3rem; margin-bottom:16px;">${isConfirmed ? '✅' : '😔'}</div>
          <p style="font-size:1rem; font-weight:600; margin-bottom:8px;">${isConfirmed ? 'Reserva confirmada' : 'Reserva cancelada'}</p>
          <p style="color:var(--gray-600); margin-bottom:28px; font-size:0.9rem;">
            ${isConfirmed ? 'Envíale la confirmación al cliente por WhatsApp.' : 'Notifica al cliente que su reserva fue cancelada.'}
          </p>
          <a href="${result.whatsappLink}" target="_blank" rel="noopener"
             style="display:inline-flex;align-items:center;gap:10px;background:#25D366;color:white;padding:14px 28px;border-radius:8px;font-weight:700;font-size:0.95rem;text-decoration:none;">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            Enviar WhatsApp al cliente
          </a>
          <p style="font-size:0.75rem; color:var(--gray-400); margin-top:16px;">
            Abre WhatsApp con el mensaje listo. Solo presiona enviar.
          </p>
        </div>
      `);
    }
  } catch (e) { showToast(e.message, 'error'); }
}

// ============================
// ORDERS
// ============================
const paymentMethodLabel = {
  cash: '💵 Efectivo',
  door: '🚪 En puerta',
  mercadopago: '💳 MercadoPago',
};

async function loadOrders(date, status) {
  const tbody = document.getElementById('ordersBody');
  tbody.innerHTML = '<tr><td colspan="9" class="table-empty">Cargando...</td></tr>';
  document.getElementById('filterOrderBtn').onclick = () => loadOrders(
    document.getElementById('filterOrderDate').value,
    document.getElementById('filterOrderStatus').value,
  );
  try {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (status) params.set('status', status);
    const data = await apiFetch(`/orders?${params}`);
    tbody.innerHTML = data.length ? data.map(o => `
      <tr>
        <td><strong>${o.order_number}</strong></td>
        <td>${o.customer_name}</td>
        <td>${o.customer_phone}</td>
        <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${o.address}</td>
        <td><strong style="color:var(--wine)">$${o.total.toLocaleString('es-CO')}</strong></td>
        <td style="font-size:0.8rem;">${paymentMethodLabel[o.payment_method] || o.payment_method || '–'}</td>
        <td><span class="status status-${o.status}">${statusLabel(o.status)}</span></td>
        <td>${new Date(o.created_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</td>
        <td class="actions-cell">
          <button class="btn-secondary btn-sm" onclick="showOrderDetail(${o.id})">Ver</button>
          ${o.status === 'pending' || o.status === 'door_pending' ? `
            <button class="btn-success btn-sm" onclick="updateOrder(${o.id},'confirmed')">✅ Confirmar</button>
            <button class="btn-danger btn-sm" onclick="rejectOrder(${o.id})">❌ Rechazar</button>
          ` : `
            <select class="filter-input" style="padding:5px 8px;font-size:0.78rem;" onchange="updateOrder(${o.id},this.value)">
              <option value="">Estado...</option>
              <option value="preparing" ${o.status==='preparing'?'selected':''}>Preparando</option>
              <option value="on_way" ${o.status==='on_way'?'selected':''}>En camino</option>
              <option value="delivered" ${o.status==='delivered'?'selected':''}>Entregado</option>
              <option value="cancelled" ${o.status==='cancelled'?'selected':''}>Cancelar</option>
            </select>
          `}
        </td>
      </tr>
    `).join('') : '<tr><td colspan="9" class="table-empty">No hay pedidos</td></tr>';
  } catch (e) { tbody.innerHTML = `<tr><td colspan="9" class="table-empty">Error: ${e.message}</td></tr>`; }
}

async function updateOrder(id, status) {
  if (!status) return;
  try {
    const result = await apiFetch(`/orders/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
    loadOrders();
    loadBadges();
    if (result.whatsappLink) {
      openModal(
        status === 'confirmed' ? '✅ Pedido confirmado' : '❌ Pedido rechazado',
        `<p style="margin-bottom:20px;color:var(--gray-600);">
          ${status === 'confirmed'
            ? 'Avísale al cliente que su pedido está confirmado y en preparación.'
            : 'Notifica al cliente que su dirección está fuera del radio de entrega.'}
        </p>
        <a href="${result.whatsappLink}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-full" style="display:flex;align-items:center;justify-content:center;gap:10px;padding:14px 24px;background:#25D366;color:#fff;border-radius:10px;font-size:1rem;font-weight:600;text-decoration:none;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.126.554 4.124 1.523 5.86L0 24l6.305-1.499A11.96 11.96 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.891 0-3.667-.493-5.207-1.357l-.374-.221-3.744.889.945-3.642-.243-.386A9.959 9.959 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/></svg>
          Enviar WhatsApp al cliente
        </a>`
      );
    } else {
      showToast('Pedido actualizado', 'success');
    }
  } catch (e) { showToast(e.message, 'error'); }
}

async function rejectOrder(id) {
  await updateOrder(id, 'cancelled');
}

async function showOrderDetail(id) {
  try {
    const orders = await apiFetch('/orders');
    const o = orders.find(x => x.id === id);
    if (!o) return;
    const items = JSON.parse(o.items);
    openModal(`Pedido ${o.order_number}`, `
      <div style="margin-bottom:20px;">
        <strong>${o.customer_name}</strong><br>
        📱 ${o.customer_phone}<br>
        📍 ${o.address}<br>
        ${o.distance_km ? `📏 ${o.distance_km.toFixed(1)} km del restaurante<br>` : ''}
        ${o.notes ? `📝 ${o.notes}` : ''}
      </div>
      <div class="order-items-list">
        ${items.map(i => `<div class="order-item-detail"><span>${i.name} ×${i.quantity}</span><span>$${(i.price * i.quantity).toLocaleString('es-CO')}</span></div>`).join('')}
        <div class="order-item-detail"><span>Domicilio</span><span>$${o.delivery_fee.toLocaleString('es-CO')}</span></div>
        <div class="order-total-detail"><span>Total</span><span>$${o.total.toLocaleString('es-CO')}</span></div>
      </div>
      <div style="text-align:center;margin-top:16px;font-size:0.8rem;color:var(--gray-400)">${paymentMethodLabel[o.payment_method] || o.payment_method || '💵 Efectivo'}</div>
    `);
  } catch (e) { showToast(e.message, 'error'); }
}

// ============================
// MENU ADMIN
// ============================
async function loadMenuAdmin() {
  const container = document.getElementById('menuAdminContent');
  container.innerHTML = '<div class="loading-row">Cargando carta...</div>';
  document.getElementById('btnNewItem').onclick = () => openItemModal();
  document.getElementById('btnManageCats').onclick = () => loadCatsModal();
  try {
    const [cats, items] = await Promise.all([
      apiFetch('/menu/admin/categories'),
      apiFetch('/menu/admin/items'),
    ]);
    container.innerHTML = cats.map(cat => {
      const catItems = items.filter(i => i.category_id === cat.id);
      return `
        <div class="menu-admin-cat">
          <div class="menu-cat-header">
            <h3>${cat.icon} ${cat.name} <span style="font-size:0.75rem;color:var(--gray-400);font-weight:400">(${catItems.length} platos)</span></h3>
            <button class="btn-secondary btn-sm" onclick="openItemModal(${cat.id})">+ Agregar plato</button>
          </div>
          <div class="menu-items-list">
            ${catItems.map(item => `
              <div class="menu-item-row">
                ${item.image_url ? `<img class="menu-item-img" src="${item.image_url}" alt="">` : '<div style="width:48px;height:48px;border-radius:8px;background:var(--gray-100);flex-shrink:0"></div>'}
                <div class="menu-item-info">
                  <div class="menu-item-name">${item.name}</div>
                  <div class="menu-item-desc">${item.description || ''}</div>
                </div>
                <div class="menu-item-price">$${item.price.toLocaleString('es-CO')}</div>
                <label class="toggle availability-toggle" title="${item.available ? 'Disponible' : 'No disponible'}">
                  <input type="checkbox" ${item.available ? 'checked' : ''} onchange="toggleItemAvailability(${item.id}, this.checked)">
                  <span class="toggle-slider"></span>
                </label>
                <button class="btn-secondary btn-sm" onclick="openItemModal(${cat.id}, ${item.id})">Editar</button>
                <button class="btn-danger btn-sm" onclick="deleteMenuItem(${item.id})">Eliminar</button>
              </div>
            `).join('') || '<div class="loading-row">Sin platos en esta categoría</div>'}
          </div>
        </div>
      `;
    }).join('');
  } catch (e) { container.innerHTML = `<div class="loading-row">Error: ${e.message}</div>`; }
}

async function toggleItemAvailability(id, available) {
  try {
    await apiFetch(`/menu/admin/items/${id}`, { method: 'PUT', body: JSON.stringify({ available }) });
  } catch (e) { showToast(e.message, 'error'); }
}

async function deleteMenuItem(id) {
  if (!confirm('¿Eliminar este plato?')) return;
  try {
    await apiFetch(`/menu/admin/items/${id}`, { method: 'DELETE' });
    showToast('Plato eliminado', 'success');
    loadMenuAdmin();
  } catch (e) { showToast(e.message, 'error'); }
}

async function openItemModal(catId, itemId) {
  try {
    const cats = await apiFetch('/menu/admin/categories');
    let item = {};
    if (itemId) {
      const items = await apiFetch('/menu/admin/items');
      item = items.find(i => i.id === itemId) || {};
    }
    openModal(itemId ? 'Editar plato' : 'Nuevo plato', `
      <form id="itemForm">
        <div class="field-group">
          <label>Categoría</label>
          <select name="category_id" required>
            ${cats.map(c => `<option value="${c.id}" ${(catId || item.category_id) == c.id ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="field-group">
          <label>Nombre *</label>
          <input type="text" name="name" value="${item.name || ''}" required>
        </div>
        <div class="field-group">
          <label>Descripción</label>
          <textarea name="description" rows="3">${item.description || ''}</textarea>
        </div>
        <div class="field-group">
          <label>Precio (COP) *</label>
          <input type="number" name="price" value="${item.price || ''}" required min="0">
        </div>
        <div class="field-group">
          <label>URL de imagen</label>
          <input type="url" name="image_url" value="${item.image_url || ''}" placeholder="https://...">
        </div>
        <div style="display:flex;gap:24px;">
          <div class="field-group" style="flex:1">
            <label>Disponible</label>
            <label class="toggle"><input type="checkbox" name="available" ${item.available !== 0 ? 'checked' : ''}><span class="toggle-slider"></span></label>
          </div>
          <div class="field-group" style="flex:1">
            <label>Destacado</label>
            <label class="toggle"><input type="checkbox" name="featured" ${item.featured ? 'checked' : ''}><span class="toggle-slider"></span></label>
          </div>
        </div>
      </form>
    `, async () => {
      const form = document.getElementById('itemForm');
      const data = Object.fromEntries(new FormData(form));
      data.available = form.querySelector('[name="available"]').checked;
      data.featured = form.querySelector('[name="featured"]').checked;
      await apiFetch(itemId ? `/menu/admin/items/${itemId}` : '/menu/admin/items', {
        method: itemId ? 'PUT' : 'POST',
        body: JSON.stringify(data),
      });
      showToast(itemId ? 'Plato actualizado' : 'Plato creado', 'success');
      closeModal();
      loadMenuAdmin();
    });
  } catch (e) { showToast(e.message, 'error'); }
}

async function loadCatsModal() {
  const cats = await apiFetch('/menu/admin/categories');
  openModal('Gestionar categorías', `
    <div id="catsListModal">
      ${cats.map(c => `
        <div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--gray-100)">
          <span style="font-size:1.2rem">${c.icon}</span>
          <span style="flex:1;font-weight:500">${c.name}</span>
          <button class="btn-danger btn-sm" onclick="deleteCat(${c.id})">Eliminar</button>
        </div>
      `).join('')}
    </div>
    <form id="newCatForm" style="margin-top:20px;">
      <div style="display:flex;gap:8px;align-items:flex-end">
        <div class="field-group" style="flex:1;margin:0">
          <label>Nueva categoría</label>
          <input type="text" name="name" placeholder="Nombre" required>
        </div>
        <div class="field-group" style="width:64px;margin:0">
          <label>Icono</label>
          <input type="text" name="icon" placeholder="🍕" maxlength="4">
        </div>
        <button type="submit" class="btn-primary">Agregar</button>
      </div>
    </form>
  `);
  document.getElementById('newCatForm').onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    await apiFetch('/menu/admin/categories', { method: 'POST', body: JSON.stringify(data) });
    showToast('Categoría creada', 'success');
    closeModal();
    loadMenuAdmin();
  };
}

async function deleteCat(id) {
  if (!confirm('¿Eliminar esta categoría y todos sus platos?')) return;
  await apiFetch(`/menu/admin/categories/${id}`, { method: 'DELETE' });
  showToast('Categoría eliminada', 'success');
  closeModal();
  loadMenuAdmin();
}

// ============================
// REVIEWS ADMIN
// ============================
async function loadReviewsAdmin() {
  const container = document.getElementById('reviewsAdminContent');
  try {
    const reviews = await apiFetch('/settings/reviews/all');
    container.innerHTML = `
      <div style="margin-bottom:20px;display:flex;align-items:center;justify-content:space-between;">
        <h3 style="font-weight:600">Todas las reseñas (${reviews.length})</h3>
      </div>
      <div class="reviews-admin-grid">
        ${reviews.map(r => `
          <div class="review-admin-card">
            <div class="review-admin-header">
              <div>
                <div class="review-admin-author">${r.customer_name}</div>
                <div class="review-admin-date">${new Date(r.created_at).toLocaleDateString('es-CO')}</div>
              </div>
              <span class="${r.approved ? 'status status-delivered' : 'status status-pending'}">${r.approved ? 'Publicada' : 'Pendiente'}</span>
            </div>
            <div class="review-admin-stars">${'★'.repeat(r.rating)}</div>
            <p class="review-admin-text">"${r.comment}"</p>
            <div class="review-admin-actions">
              <button class="btn-${r.approved ? 'secondary' : 'success'} btn-sm" onclick="toggleReview(${r.id}, ${r.approved ? 0 : 1})">
                ${r.approved ? 'Despublicar' : 'Aprobar'}
              </button>
              <button class="btn-danger btn-sm" onclick="deleteReview(${r.id})">Eliminar</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } catch (e) { container.innerHTML = `<div class="loading-row">Error: ${e.message}</div>`; }
}

async function toggleReview(id, approved) {
  await apiFetch(`/settings/reviews/${id}`, { method: 'PUT', body: JSON.stringify({ approved }) });
  showToast('Reseña actualizada', 'success');
  loadReviewsAdmin();
}

async function deleteReview(id) {
  if (!confirm('¿Eliminar esta reseña?')) return;
  await apiFetch(`/settings/reviews/${id}`, { method: 'DELETE' });
  showToast('Reseña eliminada', 'success');
  loadReviewsAdmin();
}

// ============================
// SETTINGS
// ============================
async function loadSettings() {
  try {
    const data = await apiFetch('/settings');
    const form = document.getElementById('settingsForm');
    const delivForm = document.getElementById('deliverySettingsForm');
    const hoursForm = document.getElementById('hoursForm');

    for (const [k, v] of Object.entries(data)) {
      const field = form[k] || delivForm[k] || hoursForm[k];
      if (field) {
        if (field.type === 'checkbox') field.checked = v === '1';
        else field.value = v;
      }
    }

    document.getElementById('settingsForm').onsubmit = (e) => saveSettings(e, form);
    document.getElementById('deliverySettingsForm').onsubmit = (e) => saveSettings(e, delivForm);
    document.getElementById('hoursForm').onsubmit = (e) => saveSettings(e, hoursForm);
    document.getElementById('passwordForm').onsubmit = changePassword;
  } catch (e) { console.error(e); }
}

async function saveSettings(e, form) {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  // Handle checkboxes
  form.querySelectorAll('input[type=checkbox]').forEach(cb => {
    data[cb.name] = cb.checked ? '1' : '0';
  });
  try {
    await apiFetch('/settings', { method: 'PUT', body: JSON.stringify(data) });
    showToast('Configuración guardada', 'success');
  } catch (ex) { showToast(ex.message, 'error'); }
}

async function changePassword(e) {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  const fb = document.getElementById('passwordFeedback');
  try {
    await apiFetch('/settings/password', { method: 'PUT', body: JSON.stringify(data) });
    fb.className = 'alert alert-success'; fb.textContent = '¡Contraseña actualizada!'; fb.style.display = 'block';
    e.target.reset();
  } catch (ex) {
    fb.className = 'alert alert-error'; fb.textContent = ex.message; fb.style.display = 'block';
  }
}

// ============================
// MODAL
// ============================
function openModal(title, content, onConfirm) {
  const box = document.getElementById('modalBox');
  box.innerHTML = `
    <div class="modal-header">
      <h3>${title}</h3>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>
    <div class="modal-body">${content}</div>
    <div class="modal-footer">
      <button class="btn-secondary" onclick="closeModal()">${onConfirm ? 'Cancelar' : 'Cerrar'}</button>
      ${onConfirm ? '<button class="btn-primary" id="modalConfirmBtn">Guardar</button>' : ''}
    </div>
  `;
  document.getElementById('modal').style.display = 'flex';
  if (onConfirm) {
    document.getElementById('modalConfirmBtn').onclick = async () => {
      document.getElementById('modalConfirmBtn').textContent = 'Guardando...';
      document.getElementById('modalConfirmBtn').disabled = true;
      try { await onConfirm(); }
      catch (e) { showToast(e.message, 'error'); document.getElementById('modalConfirmBtn').textContent = 'Guardar'; document.getElementById('modalConfirmBtn').disabled = false; }
    };
  }
  document.getElementById('modal').onclick = (e) => { if (e.target.id === 'modal') closeModal(); };
}

function closeModal() {
  document.getElementById('modal').style.display = 'none';
}

// ============================
// TOAST
// ============================
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast toast-${type}`;
  toast.style.display = 'block';
  setTimeout(() => { toast.style.display = 'none'; }, 3500);
}

// ============================
// HELPERS
// ============================
function statusLabel(s) {
  const labels = {
    pending: 'Pendiente', confirmed: 'Confirmada', cancelled: 'Cancelada', completed: 'Completada',
    preparing: 'Preparando', on_way: 'En camino', delivered: 'Entregado',
    mp_pending: 'Pago pendiente (MP)', door_pending: 'Pago en puerta', paid: 'Pagado',
  };
  return labels[s] || s;
}

// ============================
// CUSTOMERS
// ============================
async function loadCustomers() {
  const tbody = document.getElementById('customersBody');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="7" class="table-empty">Cargando...</td></tr>';
  try {
    const { customers } = await apiFetch('/admin/customers');
    tbody.innerHTML = customers.length ? customers.map(c => `
      <tr>
        <td>${c.phone}</td>
        <td>${c.name || '–'}</td>
        <td>${c.email || '–'}</td>
        <td><span class="badge">${c.order_count}</span></td>
        <td><span class="badge">${c.reservation_count}</span></td>
        <td>${c.total_spent > 0 ? '$' + c.total_spent.toLocaleString('es-CO') : '–'}</td>
        <td>${new Date(c.last_seen).toLocaleDateString('es-CO')}</td>
      </tr>
    `).join('') : '<tr><td colspan="7" class="table-empty">Sin clientes aún</td></tr>';
  } catch (e) { tbody.innerHTML = `<tr><td colspan="7" class="table-empty">Error: ${e.message}</td></tr>`; }

  const btnExport = document.getElementById('btnExportCustomers');
  if (btnExport) {
    btnExport.onclick = async (e) => {
      e.preventDefault();
      const resp = await fetch('/api/admin/customers/export.csv', { headers: authHeaders() });
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'clientes-mangiare.csv'; a.click();
    };
  }
}

// ============================
// EMAIL LOGS
// ============================
async function loadEmailLogs() {
  const tbody = document.getElementById('emailsBody');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="5" class="table-empty">Cargando...</td></tr>';
  const typeLabels = {
    customer_confirmed: 'Confirmación cliente',
    customer_pending: 'Pendiente (PSE)',
    customer_door: 'Pago en puerta cliente',
    customer_reservation: 'Confirmación reserva',
    restaurant_order: 'Notif. pedido',
    restaurant_door: 'Notif. pedido en puerta',
    restaurant_reservation: 'Notif. reserva',
    test: 'Email de prueba',
  };
  try {
    const { logs } = await apiFetch('/admin/email-logs');
    tbody.innerHTML = logs.length ? logs.map(l => `
      <tr>
        <td><span class="status status-${l.status === 'sent' ? 'delivered' : 'cancelled'}">${typeLabels[l.type] || l.type}</span></td>
        <td>${l.recipient}</td>
        <td style="max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${l.subject}</td>
        <td><span class="status status-${l.status === 'sent' ? 'confirmed' : 'cancelled'}">${l.status === 'sent' ? '✓ Enviado' : '✗ Error'}</span></td>
        <td>${new Date(l.sent_at).toLocaleString('es-CO')}</td>
      </tr>
    `).join('') : '<tr><td colspan="5" class="table-empty">Sin emails enviados aún</td></tr>';
  } catch (e) { tbody.innerHTML = `<tr><td colspan="5" class="table-empty">Error: ${e.message}</td></tr>`; }

  const btnTest = document.getElementById('btnTestEmail');
  if (btnTest) {
    btnTest.onclick = async () => {
      const email = prompt('Email destino para la prueba:');
      if (!email) return;
      try {
        await apiFetch('/admin/test-email', { method: 'POST', body: JSON.stringify({ email }) });
        showToast('Email de prueba enviado');
        loadEmailLogs();
      } catch (e) { showToast(e.message, 'error'); }
    };
  }
}
