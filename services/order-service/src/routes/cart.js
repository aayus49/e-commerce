const express = require('express')
const axios = require('axios')
const { PrismaClient } = require('@prisma/client')
const authenticate = require('../middleware/authenticate')

const router = express.Router()
const prisma = new PrismaClient()

// Helper: find or create a cart for the logged-in user
async function getOrCreateCart(userId) {
  let cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: true },
  })
  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      include: { items: true },
    })
  }
  return cart
}

// GET /api/cart
router.get('/', authenticate, async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user.userId)
    res.json(cart)
  } catch (err) {
    console.error('Get cart error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/cart/items  — add a product to the cart
router.post('/items', authenticate, async (req, res) => {
  const { productId, quantity = 1 } = req.body
  if (!productId) return res.status(400).json({ error: 'productId is required' })

  try {
    // Fetch product details from product-service
    const { data: product } = await axios.get(
      `${process.env.PRODUCT_SERVICE_URL}/api/products/${productId}`
    )

    if (product.stock < quantity) {
      return res.status(400).json({ error: 'Insufficient stock' })
    }

    const cart = await getOrCreateCart(req.user.userId)

    // If item already in cart, increment quantity
    const existing = cart.items.find((i) => i.productId === productId)

    if (existing) {
      const newQuantity = existing.quantity + quantity
      if (product.stock < newQuantity) {
        return res.status(400).json({ error: 'Insufficient stock' })
      }

      const updated = await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: newQuantity },
      })
      return res.json(updated)
    }

    const item = await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId,
        quantity,
        price: product.price,
        name: product.name,
      },
    })

    res.status(201).json(item)
  } catch (err) {
    if (err.response?.status === 404) {
      return res.status(404).json({ error: 'Product not found' })
    }
    console.error('Add to cart error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PUT /api/cart/items/:itemId  — update quantity
router.put('/items/:itemId', authenticate, async (req, res) => {
  const { quantity } = req.body
  if (!quantity || quantity < 1) {
    return res.status(400).json({ error: 'quantity must be at least 1' })
  }

  try {
    const existing = await prisma.cartItem.findFirst({
      where: {
        id: req.params.itemId,
        cart: { userId: req.user.userId },
      },
    })

    if (!existing) {
      return res.status(404).json({ error: 'Cart item not found' })
    }

    const { data: product } = await axios.get(
      `${process.env.PRODUCT_SERVICE_URL}/api/products/${existing.productId}`
    )

    if (product.stock < quantity) {
      return res.status(400).json({ error: 'Insufficient stock' })
    }

    const item = await prisma.cartItem.update({
      where: { id: req.params.itemId },
      data: { quantity },
    })
    res.json(item)
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

// DELETE /api/cart/items/:itemId  — remove an item
router.delete('/items/:itemId', authenticate, async (req, res) => {
  try {
    const item = await prisma.cartItem.findFirst({
      where: {
        id: req.params.itemId,
        cart: { userId: req.user.userId },
      },
    })

    if (!item) {
      return res.status(404).json({ error: 'Cart item not found' })
    }

    await prisma.cartItem.delete({ where: { id: item.id } })
    res.json({ message: 'Item removed' })
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

module.exports = router
