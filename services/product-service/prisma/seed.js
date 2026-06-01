const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const products = [
  { name: 'Mechanical Keyboard', description: 'Tactile 87-key TKL keyboard with Cherry MX Brown switches and RGB backlighting.', price: 89.99, stock: 50, category: 'Electronics' },
  { name: 'Ergonomic Mouse', description: 'Vertical ergonomic mouse with 6 programmable buttons and 2400 DPI sensor.', price: 39.99, stock: 75, category: 'Electronics' },
  { name: '27" 4K Monitor', description: 'IPS panel with 144Hz refresh rate, HDR400, and USB-C connectivity.', price: 379.99, stock: 20, category: 'Electronics' },
  { name: 'USB-C Hub', description: '7-in-1 hub with HDMI, 3x USB-A, SD card, Ethernet and 100W PD passthrough.', price: 44.99, stock: 100, category: 'Electronics' },
  { name: 'Laptop Stand', description: 'Aluminium adjustable stand compatible with laptops up to 17 inches.', price: 29.99, stock: 60, category: 'Accessories' },
  { name: 'Cable Management Kit', description: 'Velcro straps, cable clips, and under-desk tray for a clean setup.', price: 14.99, stock: 200, category: 'Accessories' },
  { name: 'Webcam 1080p', description: 'Full HD webcam with built-in ring light and noise-cancelling microphone.', price: 64.99, stock: 40, category: 'Electronics' },
  { name: 'Desk Pad', description: 'Extended mouse pad, 90x40cm, with stitched edges and non-slip rubber base.', price: 19.99, stock: 150, category: 'Accessories' },
  { name: 'Wireless Headset', description: 'Over-ear wireless headset with 30h battery life and retractable microphone.', price: 129.99, stock: 30, category: 'Electronics' },
  { name: 'LED Desk Lamp', description: 'Adjustable colour temperature (2700K–6500K) with wireless charging base.', price: 49.99, stock: 80, category: 'Accessories' },
  { name: 'Portable SSD 1TB', description: 'NVMe portable drive with USB 3.2 Gen2, up to 1050 MB/s read speed.', price: 99.99, stock: 35, category: 'Storage' },
  { name: 'Raspberry Pi 5', description: '4GB RAM, dual 4K HDMI, PCIe 2.0, and a 2.4GHz quad-core processor.', price: 59.99, stock: 25, category: 'Electronics' },
]

async function main() {
  console.log('Seeding products...')
  await prisma.product.deleteMany()
  for (const p of products) {
    await prisma.product.create({ data: p })
  }
  console.log(`Seeded ${products.length} products.`)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
