const express = require('express')
const cors = require('cors')
const client = require('prom-client')
const notifyRoutes = require('./routes/notify')

const app = express()
const PORT = process.env.PORT || 3004

const register = new client.Registry()
register.setDefaultLabels({ service: 'notification-service' })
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

const emailsSentTotal = new client.Counter({
  name: 'emails_sent_total',
  help: 'Total number of emails sent',
  labelNames: ['type', 'status'],
  registers: [register],
})

// Export so routes can use it
app.locals.emailsSentTotal = emailsSentTotal

app.use(cors())
app.use(express.json())

app.use((req, res, next) => {
  const end = httpRequestDurationMs.startTimer()
  res.on('finish', () => {
    const labels = { method: req.method, route: req.route ? req.route.path : req.path, status_code: res.statusCode }
    httpRequestsTotal.inc(labels)
    end(labels)
  })
  next()
})

app.use('/api/notify', notifyRoutes)

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'notification-service' }))

app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType)
  res.end(await register.metrics())
})

app.listen(PORT, () => console.log(`Notification service running on port ${PORT}`))
