const express = require('express')
const { PrismaClient } = require('@prisma/client')

const router = express.Router()
const prisma = new PrismaClient()

function normalizeStockItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return null
  }

  const totals = new Map()
  for (const item of items) {
    const productId = item.productId
    const quantity = Number(item.quantity)

    if (!productId || !Number.isInteger(quantity) || quantity < 1) {
      return null
    }

    totals.set(productId, (totals.get(productId) || 0) + quantity)
  }

  return [...totals.entries()].map(([productId, quantity]) => ({ productId, quantity }))
}

// GET /api/products?search=keyboard&category=Electronics&page=1&limit=12
router.get('/', async (req, res) => {
  const { search, category, page = 1, limit = 12 } = req.query
  const skip = (parseInt(page) - 1) * parseInt(limit)

  const where = {}

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ]
  }

  if (category) {
    where.category = category
  }

  try {
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.count({ where }),
    ])

    res.json({
      products,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    })
  } catch (err) {
    console.error('List products error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/products/categories  — must be before /:id to avoid being caught as an id
router.get('/categories', async (_req, res) => {
  try {
    const categories = await prisma.product.findMany({
      select: { category: true },
      distinct: ['category'],
    })
    res.json(categories.map((c) => c.category))
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/products/reserve-stock
// Atomically decrement stock for a set of order items.
router.post('/reserve-stock', async (req, res) => {
  const items = normalizeStockItems(req.body.items)
  if (!items) {
    return res.status(400).json({ error: 'items must include productId and quantity' })
  }

  try {
    const products = await prisma.$transaction(async (tx) => {
      const reserved = []

      for (const item of items) {
        const result = await tx.product.updateMany({
          where: {
            id: item.productId,
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        })

        if (result.count === 0) {
          const product = await tx.product.findUnique({ where: { id: item.productId } })
          const name = product?.name || 'Product'
          const available = product?.stock || 0
          const error = new Error(`${name} only has ${available} left`)
          error.statusCode = product ? 409 : 404
          throw error
        }

        reserved.push(
          await tx.product.findUnique({
            where: { id: item.productId },
          })
        )
      }

      return reserved
    })

    res.json({ products })
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message })
    }

    console.error('Reserve stock error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/products/release-stock
// Compensating action used if order creation fails after stock is reserved.
router.post('/release-stock', async (req, res) => {
  const items = normalizeStockItems(req.body.items)
  if (!items) {
    return res.status(400).json({ error: 'items must include productId and quantity' })
  }

  try {
    await prisma.$transaction(
      items.map((item) =>
        prisma.product.updateMany({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        })
      )
    )

    res.json({ message: 'Stock released' })
  } catch (err) {
    console.error('Release stock error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
    })
    if (!product) return res.status(404).json({ error: 'Product not found' })
    res.json(product)
  } catch (err) {
    console.error('Get product error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

module.exports = router
