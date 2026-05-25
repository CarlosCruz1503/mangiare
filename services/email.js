/* Mangiare — Email Service (Resend) */

const BRAND = {
  wine: '#722F37',
  gold: '#C9A84C',
  cream: '#FDF6E3',
  dark: '#1a0a0a',
};

function cop(amount) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(amount);
}

function itemsTableHtml(items) {
  return items.map(i =>
    `<tr>
      <td style="padding:8px 0;border-bottom:1px solid #2a1a1a;color:#e8d5b0;">${i.name}</td>
      <td style="padding:8px 0;border-bottom:1px solid #2a1a1a;color:#e8d5b0;text-align:center;">×${i.quantity}</td>
      <td style="padding:8px 0;border-bottom:1px solid #2a1a1a;color:#e8d5b0;text-align:right;">${cop(i.price * i.quantity)}</td>
    </tr>`
  ).join('');
}

function emailWrapper(content) {
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0d0505;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0d0505;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#1a0a0a;border:1px solid #3a1a1a;border-radius:4px;overflow:hidden;">
        <!-- Header -->
        <tr>
          <td style="background:${BRAND.wine};padding:28px 40px;text-align:center;">
            <div style="font-family:Georgia,serif;font-size:28px;font-weight:700;letter-spacing:0.15em;color:#fff;">MANGIARE</div>
            <div style="font-size:12px;letter-spacing:0.2em;color:rgba(255,255,255,0.7);margin-top:4px;text-transform:uppercase;">Pizzeria y Enoteca</div>
          </td>
        </tr>
        <!-- Body -->
        <tr><td style="padding:36px 40px;">
          ${content}
        </td></tr>
        <!-- Footer -->
        <tr>
          <td style="background:#0d0505;padding:20px 40px;text-align:center;border-top:1px solid #2a1a1a;">
            <p style="margin:0;font-size:12px;color:#666;font-family:Georgia,serif;">Avenida Carrera 24 #39b-52, Parkway, Bogotá</p>
            <p style="margin:6px 0 0;font-size:11px;color:#444;">© Mangiare Pizzeria y Enoteca</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function orderSummaryHtml({ items, subtotal, deliveryFee, total }) {
  return `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;">
      <thead>
        <tr>
          <th style="text-align:left;padding:8px 0;border-bottom:1px solid #3a1a1a;color:${BRAND.gold};font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;">Plato</th>
          <th style="text-align:center;padding:8px 0;border-bottom:1px solid #3a1a1a;color:${BRAND.gold};font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;">Cant.</th>
          <th style="text-align:right;padding:8px 0;border-bottom:1px solid #3a1a1a;color:${BRAND.gold};font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        ${itemsTableHtml(items)}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="2" style="padding:10px 0 4px;color:#888;font-size:13px;">Subtotal</td>
          <td style="text-align:right;padding:10px 0 4px;color:#ccc;font-size:13px;">${cop(subtotal)}</td>
        </tr>
        <tr>
          <td colspan="2" style="padding:4px 0;color:#888;font-size:13px;">Domicilio</td>
          <td style="text-align:right;padding:4px 0;color:#ccc;font-size:13px;">${cop(deliveryFee)}</td>
        </tr>
        <tr>
          <td colspan="2" style="padding:12px 0 0;font-size:18px;font-weight:700;color:#fff;">Total</td>
          <td style="text-align:right;padding:12px 0 0;font-size:18px;font-weight:700;color:${BRAND.gold};">${cop(total)}</td>
        </tr>
      </tfoot>
    </table>
  `;
}

// ============================
// CUSTOMER TEMPLATES
// ============================

function orderConfirmedCustomerHtml({ order, items, subtotal, deliveryFee, total }) {
  const content = `
    <p style="color:${BRAND.gold};font-size:13px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Pedido Confirmado</p>
    <h2 style="margin:0 0 4px;font-size:24px;color:#fff;font-family:Georgia,serif;">¡Tu pedido está confirmado!</h2>
    <p style="margin:0 0 24px;color:#aaa;font-size:14px;">Pedido <strong style="color:${BRAND.gold};">#${order.order_number}</strong></p>

    <p style="color:#ccc;margin:0 0 20px;font-size:14px;line-height:1.6;">
      Hola <strong style="color:#fff;">${order.customer_name}</strong>, tu pago fue procesado exitosamente.
      Estamos preparando tu pedido y lo llevaremos a tu puerta pronto.
    </p>

    ${orderSummaryHtml({ items, subtotal, deliveryFee, total })}

    <div style="background:#0d0505;border:1px solid #2a1a1a;border-radius:4px;padding:16px 20px;margin-top:24px;">
      <p style="margin:0 0 8px;font-size:12px;color:${BRAND.gold};letter-spacing:0.1em;text-transform:uppercase;">Dirección de entrega</p>
      <p style="margin:0;color:#ccc;font-size:14px;">${order.address}</p>
      ${order.notes ? `<p style="margin:8px 0 0;color:#888;font-size:13px;font-style:italic;">"${order.notes}"</p>` : ''}
    </div>

    <p style="margin:24px 0 0;color:#666;font-size:12px;text-align:center;">Tiempo estimado de entrega: 45–60 minutos</p>
  `;
  return emailWrapper(content);
}

function orderPendingCustomerHtml({ order, items, subtotal, deliveryFee, total }) {
  const content = `
    <p style="color:${BRAND.gold};font-size:13px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Pago en Proceso</p>
    <h2 style="margin:0 0 4px;font-size:24px;color:#fff;font-family:Georgia,serif;">Tu pedido está registrado</h2>
    <p style="margin:0 0 24px;color:#aaa;font-size:14px;">Pedido <strong style="color:${BRAND.gold};">#${order.order_number}</strong></p>

    <p style="color:#ccc;margin:0 0 20px;font-size:14px;line-height:1.6;">
      Hola <strong style="color:#fff;">${order.customer_name}</strong>, recibimos tu pedido. Tu pago está siendo procesado
      (puede tardar unos minutos en confirmarse). Te notificaremos cuando esté aprobado.
    </p>

    ${orderSummaryHtml({ items, subtotal, deliveryFee, total })}

    <div style="background:#0d0505;border:1px solid #2a1a1a;border-radius:4px;padding:16px 20px;margin-top:24px;">
      <p style="margin:0 0 8px;font-size:12px;color:${BRAND.gold};letter-spacing:0.1em;text-transform:uppercase;">Dirección de entrega</p>
      <p style="margin:0;color:#ccc;font-size:14px;">${order.address}</p>
    </div>
  `;
  return emailWrapper(content);
}

function doorOrderCustomerHtml({ order, items, subtotal, deliveryFee, total }) {
  const content = `
    <p style="color:${BRAND.gold};font-size:13px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Pedido Registrado</p>
    <h2 style="margin:0 0 4px;font-size:24px;color:#fff;font-family:Georgia,serif;">¡Pedido recibido!</h2>
    <p style="margin:0 0 24px;color:#aaa;font-size:14px;">Pedido <strong style="color:${BRAND.gold};">#${order.order_number}</strong></p>

    <p style="color:#ccc;margin:0 0 20px;font-size:14px;line-height:1.6;">
      Hola <strong style="color:#fff;">${order.customer_name}</strong>, tu pedido fue registrado.
      Pagarás <strong style="color:${BRAND.gold};">${cop(total)}</strong> cuando recibas tu pedido.
      Te contactaremos pronto para coordinar la entrega.
    </p>

    ${orderSummaryHtml({ items, subtotal, deliveryFee, total })}

    <div style="background:#0d0505;border:1px solid #2a1a1a;border-radius:4px;padding:16px 20px;margin-top:24px;">
      <p style="margin:0 0 8px;font-size:12px;color:${BRAND.gold};letter-spacing:0.1em;text-transform:uppercase;">Dirección de entrega</p>
      <p style="margin:0;color:#ccc;font-size:14px;">${order.address}</p>
      ${order.notes ? `<p style="margin:8px 0 0;color:#888;font-size:13px;font-style:italic;">"${order.notes}"</p>` : ''}
    </div>

    <div style="background:#1a1000;border:1px solid #3a2a00;border-radius:4px;padding:14px 20px;margin-top:16px;text-align:center;">
      <p style="margin:0;color:${BRAND.gold};font-size:14px;font-weight:700;">Pago en puerta: ${cop(total)}</p>
      <p style="margin:4px 0 0;color:#888;font-size:12px;">Aceptamos efectivo y transferencias</p>
    </div>
  `;
  return emailWrapper(content);
}

function restaurantOrderHtml({ order, items, subtotal, deliveryFee, total, paymentMethod }) {
  const paymentLabels = { mercadopago: '💳 MercadoPago', door: '🚪 Pago en puerta', cash: '💵 Efectivo' };
  const payLabel = paymentLabels[paymentMethod] || paymentMethod;
  const content = `
    <p style="color:${BRAND.gold};font-size:13px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Nuevo Pedido</p>
    <h2 style="margin:0 0 4px;font-size:24px;color:#fff;font-family:Georgia,serif;">Pedido #${order.order_number}</h2>
    <p style="margin:0 0 24px;color:#aaa;font-size:14px;">${payLabel}</p>

    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
      <tr>
        <td style="padding:6px 0;color:#888;font-size:13px;width:40%;">Cliente</td>
        <td style="padding:6px 0;color:#e8d5b0;font-weight:600;">${order.customer_name}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#888;font-size:13px;">Teléfono</td>
        <td style="padding:6px 0;color:#e8d5b0;">${order.customer_phone}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#888;font-size:13px;">Email</td>
        <td style="padding:6px 0;color:#e8d5b0;">${order.customer_email || '–'}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#888;font-size:13px;">Dirección</td>
        <td style="padding:6px 0;color:#e8d5b0;">${order.address}</td>
      </tr>
      ${order.notes ? `<tr><td style="padding:6px 0;color:#888;font-size:13px;vertical-align:top;">Notas</td><td style="padding:6px 0;color:#e8d5b0;font-style:italic;">"${order.notes}"</td></tr>` : ''}
    </table>

    ${orderSummaryHtml({ items, subtotal, deliveryFee, total })}
  `;
  return emailWrapper(content);
}

// ============================
// RESERVATION TEMPLATES
// ============================

function reservationConfirmedHtml({ reservation }) {
  const content = `
    <p style="color:${BRAND.gold};font-size:13px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Reserva Confirmada</p>
    <h2 style="margin:0 0 4px;font-size:24px;color:#fff;font-family:Georgia,serif;">¡Te esperamos, ${reservation.name}!</h2>
    <p style="margin:0 0 28px;color:#aaa;font-size:14px;">Tu reserva en Mangiare está confirmada</p>

    <div style="background:#0d0505;border:1px solid #3a1a1a;border-radius:4px;padding:24px;margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="padding:8px 0;color:#888;font-size:13px;width:40%;border-bottom:1px solid #2a1a1a;">Fecha</td>
          <td style="padding:8px 0;color:#fff;font-size:15px;font-weight:700;border-bottom:1px solid #2a1a1a;">${reservation.date}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#888;font-size:13px;border-bottom:1px solid #2a1a1a;">Hora</td>
          <td style="padding:8px 0;color:#fff;font-size:15px;font-weight:700;border-bottom:1px solid #2a1a1a;">${reservation.time}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#888;font-size:13px;">Personas</td>
          <td style="padding:8px 0;color:#fff;font-size:15px;font-weight:700;">${reservation.guests} persona${reservation.guests != 1 ? 's' : ''}</td>
        </tr>
      </table>
    </div>

    <div style="background:#0d0505;border:1px solid #2a1a1a;border-radius:4px;padding:16px 20px;text-align:center;">
      <p style="margin:0 0 4px;font-size:12px;color:${BRAND.gold};letter-spacing:0.1em;text-transform:uppercase;">Dirección</p>
      <p style="margin:0;color:#ccc;font-size:14px;">Avenida Carrera 24 #39b-52, Parkway, Bogotá</p>
    </div>

    ${reservation.notes ? `<p style="margin:20px 0 0;color:#888;font-size:13px;font-style:italic;text-align:center;">"${reservation.notes}"</p>` : ''}
    <p style="margin:20px 0 0;color:#666;font-size:12px;text-align:center;">¿Necesitas modificar o cancelar? Contáctanos directamente.</p>
  `;
  return emailWrapper(content);
}

function restaurantReservationHtml({ reservation }) {
  const content = `
    <p style="color:${BRAND.gold};font-size:13px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Nueva Reserva</p>
    <h2 style="margin:0 0 4px;font-size:24px;color:#fff;font-family:Georgia,serif;">${reservation.name}</h2>
    <p style="margin:0 0 24px;color:#aaa;font-size:14px;">${reservation.date} a las ${reservation.time}</p>

    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
      <tr>
        <td style="padding:8px 0;color:#888;font-size:13px;width:40%;border-bottom:1px solid #2a1a1a;">Cliente</td>
        <td style="padding:8px 0;color:#e8d5b0;font-weight:600;border-bottom:1px solid #2a1a1a;">${reservation.name}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#888;font-size:13px;border-bottom:1px solid #2a1a1a;">Teléfono</td>
        <td style="padding:8px 0;color:#e8d5b0;border-bottom:1px solid #2a1a1a;">${reservation.phone}</td>
      </tr>
      ${reservation.email ? `<tr><td style="padding:8px 0;color:#888;font-size:13px;border-bottom:1px solid #2a1a1a;">Email</td><td style="padding:8px 0;color:#e8d5b0;border-bottom:1px solid #2a1a1a;">${reservation.email}</td></tr>` : ''}
      <tr>
        <td style="padding:8px 0;color:#888;font-size:13px;border-bottom:1px solid #2a1a1a;">Fecha</td>
        <td style="padding:8px 0;color:#fff;font-weight:700;border-bottom:1px solid #2a1a1a;">${reservation.date}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#888;font-size:13px;border-bottom:1px solid #2a1a1a;">Hora</td>
        <td style="padding:8px 0;color:#fff;font-weight:700;border-bottom:1px solid #2a1a1a;">${reservation.time}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#888;font-size:13px;">Personas</td>
        <td style="padding:8px 0;color:#e8d5b0;">${reservation.guests} persona${reservation.guests != 1 ? 's' : ''}</td>
      </tr>
      ${reservation.notes ? `<tr><td style="padding:8px 0;color:#888;font-size:13px;vertical-align:top;border-top:1px solid #2a1a1a;margin-top:4px;">Notas</td><td style="padding:8px 0;color:#e8d5b0;font-style:italic;border-top:1px solid #2a1a1a;">"${reservation.notes}"</td></tr>` : ''}
    </table>
  `;
  return emailWrapper(content);
}

// ============================
// SEND + LOG
// ============================

async function sendAndLog(db, to, subject, html, orderId, type) {
  const resend = global._resend;
  const senderEmail = process.env.SENDER_EMAIL || 'reservas@mangiare.co';
  const restaurantName = 'Mangiare Pizzeria y Enoteca';
  if (!resend) {
    console.log(`Resend no configurado — email omitido (${type} → ${to})`);
    return;
  }
  if (!to) {
    console.log(`Email omitido — sin destinatario (${type})`);
    return;
  }
  try {
    await resend.emails.send({ from: `${restaurantName} <${senderEmail}>`, to, subject, html });
    db.prepare(`INSERT INTO email_logs (order_id, recipient, subject, type, status) VALUES (?, ?, ?, ?, 'sent')`).run(String(orderId || ''), to, subject, type);
  } catch(err) {
    db.prepare(`INSERT INTO email_logs (order_id, recipient, subject, type, status, error) VALUES (?, ?, ?, ?, 'failed', ?)`).run(String(orderId || ''), to, subject, type, err.message);
    console.error(`Email error (${type}):`, err.message);
  }
}

module.exports = {
  sendAndLog,
  orderConfirmedCustomerHtml,
  orderPendingCustomerHtml,
  doorOrderCustomerHtml,
  restaurantOrderHtml,
  reservationConfirmedHtml,
  restaurantReservationHtml,
};
