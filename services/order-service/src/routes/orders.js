const express = require('express')
const axios = require('axios')
const { PrismaClient } = require('@prisma/client')
const authenticate = require('../middleware/authenticate')

const router = express.Router()
const prisma = new PrismaClient()

// POST /api/orders  — place order from current cart
router.post('/', authenticate, async (req, res) => {
  const userId = req.user.userId

  try {
    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: { items: true },
    })

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty' })
    }

    const total = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0)

    // Create the order and its items in a transaction
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          userId,
          total,
          status: 'CONFIRMED',
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.price,
              name: item.name,
            })),
          },
        },
        include: { items: true },
      })

      // Clear the cart after placing the order
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } })

      return newOrder
    })

    // Fire-and-forget: notify the notification service.
    // We don't await this — a notification failure should not block the order response.
    axios
      .post(`${process.env.NOTIFICATION_SERVICE_URL}/api/notify/order`, {
        userEmail: req.user.email,
        orderId: order.id,
        items: order.items,
        total: order.total,
      })
      .catch((err) => {
        console.error('Notification service unreachable:', err.message)
      })

    res.status(201).json(order)
  } catch (err) {
    console.error('Place order error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/orders  — list user's orders
router.get('/', authenticate, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.userId },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    })
    res.json(orders)
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/orders/:id  — single order
router.get('/:id', authenticate, async (req, res) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
      include: { items: true },
    })
    if (!order) return res.status(404).json({ error: 'Order not found' })
    res.json(order)
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

module.exports = router
