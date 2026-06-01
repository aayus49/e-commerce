const express = require('express')
const { PrismaClient } = require('@prisma/client')

const router = express.Router()
const prisma = new PrismaClient()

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
