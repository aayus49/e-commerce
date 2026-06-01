const express = require('express')
const { sendOrderConfirmation } = require('../mailer')

const router = express.Router()

// POST /api/notify/order
// Called internally by the order-service after a successful order placement.
router.post('/order', async (req, res) => {
  const { userEmail, orderId, items, total } = req.body

  if (!userEmail || !orderId || !items || total == null) {
    return res.status(400).json({ error: 'userEmail, orderId, items, and total are required' })
  }

  const emailsSentTotal = req.app.locals.emailsSentTotal

  try {
    await sendOrderConfirmation({ userEmail, orderId, items, total })
    emailsSentTotal.inc({ type: 'order_confirmation', status: 'success' })
    res.json({ message: 'Order confirmation email sent' })
  } catch (err) {
    console.error('Email send failed:', err.message)
    emailsSentTotal.inc({ type: 'order_confirmation', status: 'failure' })
    // Return 202 so the order-service fire-and-forget doesn't retry endlessly
    res.status(202).json({ message: 'Email queued but delivery failed', error: err.message })
  }
})

module.exports = router
