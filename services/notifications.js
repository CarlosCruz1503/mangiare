// Genera links de WhatsApp preformateados para notificar al restaurante

function buildReservationWhatsApp({ whatsapp, reservation }) {
  const text = encodeURIComponent(
    `🍕 *NUEVA RESERVA — Mangiare*\n\n` +
    `👤 *${reservation.name}*\n` +
    `📱 ${reservation.phone}\n` +
    `📅 ${reservation.date} a las ${reservation.time}\n` +
    `👥 ${reservation.guests} persona${reservation.guests !== 1 ? 's' : ''}\n` +
    (reservation.notes ? `📝 ${reservation.notes}\n` : '') +
    `\n_Confirma o cancela desde el admin._`
  );
  return `https://wa.me/${whatsapp}?text=${text}`;
}

function buildOrderWhatsApp({ whatsapp, order }) {
  const items = JSON.parse(order.items);
  const itemsList = items.map(i => `  • ${i.name} x${i.quantity} — $${(i.price * i.quantity).toLocaleString('es-CO')}`).join('\n');
  const text = encodeURIComponent(
    `🛵 *NUEVO PEDIDO #${order.order_number} — Mangiare*\n\n` +
    `👤 *${order.customer_name}*\n` +
    `📱 ${order.customer_phone}\n` +
    `📍 ${order.address}\n` +
    (order.distance_km ? `📏 ${order.distance_km.toFixed(1)} km del restaurante\n` : '') +
    `\n*Pedido:*\n${itemsList}\n\n` +
    `Subtotal: $${order.subtotal.toLocaleString('es-CO')}\n` +
    `Domicilio: $${order.delivery_fee.toLocaleString('es-CO')}\n` +
    `*TOTAL: $${order.total.toLocaleString('es-CO')}*\n` +
    `💵 Pago contra entrega\n` +
    (order.notes ? `📝 ${order.notes}` : '')
  );
  return `https://wa.me/${whatsapp}?text=${text}`;
}

function buildOrderConfirmationToCustomer({ order }) {
  const text = encodeURIComponent(
    `¡Hola ${order.customer_name}! 👋\n\n` +
    `✅ *Tu pedido en Mangiare está confirmado.*\n\n` +
    `🔖 *Pedido:* ${order.order_number}\n` +
    `📍 *Dirección:* ${order.address}\n` +
    `💵 *Total:* $${order.total.toLocaleString('es-CO')}\n\n` +
    `Estamos preparando tu pedido. Tiempo estimado: 45–60 min.\n\n` +
    `¡Gracias por pedir con nosotros! 🍕`
  );
  return `https://wa.me/${order.customer_phone.replace(/\D/g, '')}?text=${text}`;
}

function buildOrderRejectionToCustomer({ order }) {
  const text = encodeURIComponent(
    `¡Hola ${order.customer_name}! 👋\n\n` +
    `😔 *No podemos entregar tu pedido (${order.order_number}).*\n\n` +
    `Tu dirección está fuera de nuestra zona de domicilios (máx. 10 km).\n\n` +
    `Te invitamos a visitarnos en:\n` +
    `📍 Avenida Carrera 24 #39b-52, Parkway, Bogotá\n\n` +
    `¡Con gusto te atendemos aquí! 🍕🍷`
  );
  return `https://wa.me/${order.customer_phone.replace(/\D/g, '')}?text=${text}`;
}

function buildReservationCancellationToCustomer({ reservation }) {
  const text = encodeURIComponent(
    `¡Hola ${reservation.name}! 👋\n\n` +
    `😔 *Lamentablemente no podemos confirmar tu reserva en Mangiare.*\n\n` +
    `📅 *Fecha solicitada:* ${reservation.date} a las ${reservation.time}\n\n` +
    `Si deseas reagendar, escríbenos o llámanos con gusto.\n\n` +
    `📍 Avenida Carrera 24 #39b-52, Parkway, Bogotá\n` +
    `¡Esperamos verte pronto! 🍕🍷`
  );
  return `https://wa.me/${reservation.phone.replace(/\D/g, '')}?text=${text}`;
}

function buildReservationConfirmationToCustomer({ reservation }) {
  const text = encodeURIComponent(
    `¡Hola ${reservation.name}! 👋\n\n` +
    `✅ *Tu reserva en Mangiare está confirmada.*\n\n` +
    `📅 *Fecha:* ${reservation.date}\n` +
    `🕐 *Hora:* ${reservation.time}\n` +
    `👥 *Personas:* ${reservation.guests}\n\n` +
    `📍 Avenida Carrera 24 #39b-52, Parkway, Bogotá\n\n` +
    `¡Te esperamos! 🍕🍷`
  );
  return `https://wa.me/${reservation.phone.replace(/\D/g, '')}?text=${text}`;
}

// Haversine distance in km
function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

module.exports = { buildReservationWhatsApp, buildOrderWhatsApp, buildOrderConfirmationToCustomer, buildOrderRejectionToCustomer, buildReservationConfirmationToCustomer, buildReservationCancellationToCustomer, haversineKm };
