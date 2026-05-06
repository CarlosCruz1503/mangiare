const nodemailer = require('nodemailer');

function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendReservationEmail({ reservation, restaurantEmail }) {
  if (!process.env.SMTP_USER) return;
  const t = getTransporter();
  const subject = `Nueva reserva — ${reservation.name} | ${reservation.date} ${reservation.time}`;
  const html = `
    <div style="font-family: Georgia, serif; max-width:600px; margin:auto; background:#fff; border:1px solid #eee; padding:32px;">
      <h2 style="color:#722F37; font-size:24px; margin-bottom:4px;">🍕 Nueva Reserva</h2>
      <p style="color:#666; margin-top:0;">Mangiare Pizzeria y Enoteca</p>
      <hr style="border:none; border-top:1px solid #eee; margin:24px 0;">
      <table style="width:100%; border-collapse:collapse;">
        <tr><td style="padding:8px 0; color:#999; width:40%;">Cliente</td><td style="padding:8px 0; font-weight:bold;">${reservation.name}</td></tr>
        <tr><td style="padding:8px 0; color:#999;">Teléfono</td><td style="padding:8px 0;">${reservation.phone}</td></tr>
        ${reservation.email ? `<tr><td style="padding:8px 0; color:#999;">Email</td><td style="padding:8px 0;">${reservation.email}</td></tr>` : ''}
        <tr><td style="padding:8px 0; color:#999;">Fecha</td><td style="padding:8px 0; font-weight:bold;">${reservation.date}</td></tr>
        <tr><td style="padding:8px 0; color:#999;">Hora</td><td style="padding:8px 0; font-weight:bold;">${reservation.time}</td></tr>
        <tr><td style="padding:8px 0; color:#999;">Personas</td><td style="padding:8px 0;">${reservation.guests} persona${reservation.guests !== 1 ? 's' : ''}</td></tr>
        ${reservation.notes ? `<tr><td style="padding:8px 0; color:#999; vertical-align:top;">Notas</td><td style="padding:8px 0;">${reservation.notes}</td></tr>` : ''}
      </table>
      <hr style="border:none; border-top:1px solid #eee; margin:24px 0;">
      <p style="color:#999; font-size:13px; text-align:center;">Gestiona esta reserva en tu <a href="http://localhost:3000/admin" style="color:#722F37;">panel de administración</a></p>
    </div>
  `;
  await t.sendMail({ from: process.env.SMTP_USER, to: restaurantEmail, subject, html });
}

async function sendOrderEmail({ order, restaurantEmail }) {
  if (!process.env.SMTP_USER) return;
  const t = getTransporter();
  const items = JSON.parse(order.items);
  const itemsHtml = items.map(i =>
    `<tr><td style="padding:6px 0;">${i.name}</td><td style="padding:6px 0; text-align:center;">${i.quantity}</td><td style="padding:6px 0; text-align:right;">$${(i.price * i.quantity).toLocaleString('es-CO')}</td></tr>`
  ).join('');
  const subject = `Nuevo pedido #${order.order_number} — ${order.customer_name}`;
  const html = `
    <div style="font-family: Georgia, serif; max-width:600px; margin:auto; background:#fff; border:1px solid #eee; padding:32px;">
      <h2 style="color:#722F37; font-size:24px; margin-bottom:4px;">🛵 Nuevo Pedido #${order.order_number}</h2>
      <p style="color:#666; margin-top:0;">Mangiare Pizzeria y Enoteca</p>
      <hr style="border:none; border-top:1px solid #eee; margin:24px 0;">
      <h3 style="color:#333; font-size:16px;">Cliente</h3>
      <table style="width:100%; border-collapse:collapse;">
        <tr><td style="padding:6px 0; color:#999; width:40%;">Nombre</td><td style="padding:6px 0; font-weight:bold;">${order.customer_name}</td></tr>
        <tr><td style="padding:6px 0; color:#999;">Teléfono</td><td style="padding:6px 0;">${order.customer_phone}</td></tr>
        <tr><td style="padding:6px 0; color:#999;">Dirección</td><td style="padding:6px 0;">${order.address}</td></tr>
        ${order.distance_km ? `<tr><td style="padding:6px 0; color:#999;">Distancia</td><td style="padding:6px 0;">${order.distance_km.toFixed(1)} km</td></tr>` : ''}
      </table>
      <hr style="border:none; border-top:1px solid #eee; margin:24px 0;">
      <h3 style="color:#333; font-size:16px;">Pedido</h3>
      <table style="width:100%; border-collapse:collapse;">
        <thead><tr style="border-bottom:1px solid #eee;"><th style="text-align:left; padding:6px 0; color:#999; font-weight:normal;">Ítem</th><th style="color:#999; font-weight:normal;">Cant.</th><th style="color:#999; font-weight:normal; text-align:right;">Subtotal</th></tr></thead>
        <tbody>${itemsHtml}</tbody>
        <tfoot>
          <tr style="border-top:1px solid #eee;"><td colspan="2" style="padding:8px 0; color:#999;">Subtotal</td><td style="text-align:right; padding:8px 0;">$${order.subtotal.toLocaleString('es-CO')}</td></tr>
          <tr><td colspan="2" style="padding:4px 0; color:#999;">Domicilio</td><td style="text-align:right; padding:4px 0;">$${order.delivery_fee.toLocaleString('es-CO')}</td></tr>
          <tr><td colspan="2" style="padding:8px 0; font-weight:bold; font-size:16px;">Total</td><td style="text-align:right; padding:8px 0; font-weight:bold; font-size:16px; color:#722F37;">$${order.total.toLocaleString('es-CO')}</td></tr>
        </tfoot>
      </table>
      ${order.notes ? `<p style="background:#f9f9f9; padding:12px; border-radius:6px; font-style:italic;">"${order.notes}"</p>` : ''}
      <p style="color:#999; font-size:12px; margin-top:24px; text-align:center;">Pago: Contra entrega en efectivo</p>
    </div>
  `;
  await t.sendMail({ from: process.env.SMTP_USER, to: restaurantEmail, subject, html });
}

async function sendReservationConfirmation({ reservation }) {
  if (!process.env.SMTP_USER || !reservation.email) return;
  const t = getTransporter();
  const html = `
    <div style="font-family: Georgia, serif; max-width:600px; margin:auto; background:#fff; border:1px solid #eee; padding:32px; text-align:center;">
      <h1 style="color:#722F37; font-size:28px;">Mangiare</h1>
      <p style="color:#666; font-style:italic;">Pizzeria y Enoteca</p>
      <hr style="border:none; border-top:1px solid #eee; margin:24px 0;">
      <h2 style="color:#333;">¡Reserva confirmada, ${reservation.name}!</h2>
      <p style="color:#666;">Te esperamos el <strong>${reservation.date}</strong> a las <strong>${reservation.time}</strong> para <strong>${reservation.guests} persona${reservation.guests !== 1 ? 's' : ''}</strong>.</p>
      <div style="background:#FDF6E3; border-radius:8px; padding:20px; margin:24px 0;">
        <p style="margin:0; color:#722F37;">📍 Avenida Carrera 24 #39b-52, Parkway, Bogotá</p>
      </div>
      <p style="color:#999; font-size:13px;">Si necesitas cancelar o modificar tu reserva, llámanos al restaurante.</p>
    </div>
  `;
  await t.sendMail({ from: process.env.SMTP_USER, to: reservation.email, subject: `Reserva confirmada en Mangiare — ${reservation.date}`, html });
}

module.exports = { sendReservationEmail, sendOrderEmail, sendReservationConfirmation };
