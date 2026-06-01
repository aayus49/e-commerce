const express = require('express')
const cors = require('cors')
const client = require('prom-client')
const authRoutes = require('./routes/auth')

const app = express()
const PORT = process.env.PORT || 3001

// ── Prometheus setup ──────────────────────────────────────────────────────────
// A dedicated registry keeps this service's metrics isolated.
// Phase 3 will add more granular per-route labels and histograms.
const register = new client.Registry()
register.setDefaultLabels({ service: 'user-service' })
client.collectDefaultMetrics({ register })

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
})

const httpRequestDurationMs = new client.Histogram({
  name: 'http_request_duration_ms',
  help: 'HTTP request duration in milliseconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [5, 10, 25, 50, 100, 250, 500, 1000, 2500],
  registers: [register],
})

const activeConnections = new client.Gauge({
  name: 'active_connections',
  help: 'Number of active connections',
  registers: [register],
})

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors())
app.use(express.json())

// Track every request for Prometheus
app.use((req, res, next) => {
  activeConnections.inc()
  const end = httpRequestDurationMs.startTimer()

  res.on('finish', () => {
    const labels = {
      method: req.method,
      route: req.route ? req.route.path : req.path,
      status_code: res.statusCode,
    }
    httpRequestsTotal.inc(labels)
    end(labels)
    activeConnections.dec()
  })

  next()
})

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes)

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'user-service' })
})

// Prometheus scrape endpoint — Prometheus will call this every 15s
app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType)
  res.end(await register.metrics())
})

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`User service running on port ${PORT}`)
})
