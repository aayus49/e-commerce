const nodemailer = require('nodemailer')

// Creates a transporter. For local dev, Nodemailer can also use
// Ethereal (https://ethereal.email) as a fake SMTP — swap in
// nodemailer.createTestAccount() to avoid needing real credentials.
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })
}

function buildOrderConfirmationHtml({ orderId, items, total }) {
  const rows = items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #eee;">${item.name}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right;">£${(item.price * item.quantity).toFixed(2)}</td>
      </tr>`
    )
    .join('')

  return `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#333;">
      <h2 style="color:#1a1a1a;">Order confirmed 🎉</h2>
      <p>Thank you for your order. We'll get it shipped as soon as possible.</p>
      <p style="color:#666;font-size:13px;">Order ID: <code>${orderId}</code></p>

      <table style="width:100%;border-collapse:collapse;margin:20px 0;">
        <thead>
          <tr style="background:#f5f5f5;">
            <th style="padding:8px 12px;text-align:left;">Item</th>
            <th style="padding:8px 12px;">Qty</th>
            <th style="padding:8px 12px;text-align:right;">Subtotal</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="padding:12px;font-weight:600;">Total</td>
            <td style="padding:12px;font-weight:600;text-align:right;">£${total.toFixed(2)}</td>
          </tr>
        </tfoot>
      </table>

      <p style="color:#888;font-size:12px;margin-top:32px;">
        This is an automated message from your dissertation demo shop.
      </p>
    </div>
  `
}

async function sendOrderConfirmation({ userEmail, orderId, items, total }) {
  const transporter = createTransporter()

  const info = await transporter.sendMail({
    from: `"Demo Shop" <${process.env.FROM_EMAIL}>`,
    to: userEmail,
    subject: `Order confirmed — #${orderId.slice(0, 8).toUpperCase()}`,
    html: buildOrderConfirmationHtml({ orderId, items, total }),
  })

  return info
}

module.exports = { sendOrderConfirmation }
