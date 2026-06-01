# Dissertation Demo Shop — Phase 1

A microservices e-commerce application built for the dissertation:
**"Performance Optimisation of Microservices in Kubernetes Using Intelligent Resource Management"**

## Architecture

```
frontend  (React + Vite + Tailwind)  →  nginx proxy
   ├── /api/auth/*      →  user-service        :3001  (Node/Express + Prisma)
   ├── /api/products/*  →  product-service     :3002  (Node/Express + Prisma)
   ├── /api/cart/*      →  order-service       :3003  (Node/Express + Prisma)
   └── /api/orders/*    →  order-service       :3003
                              └── fires HTTP → notification-service :3004 (Nodemailer)

All services expose /metrics for Prometheus scraping (Phase 3).
```

## Databases
Each service owns its own database on the shared PostgreSQL instance:
- `user_db` — users table
- `product_db` — products table
- `order_db` — carts, cart_items, orders, order_items tables

---

## Running locally (Docker — recommended)

### Prerequisites
- Docker + Docker Compose

```bash
# 1. Clone and enter the project
cd ecom-app

# 2. Start everything
docker compose up --build

# 3. The app is now at http://localhost
```

The product-service seeds 12 sample products on first startup.

### Email configuration (optional)
By default the notification-service will log email failures but won't block orders.
To enable real emails, set your Gmail credentials in `docker-compose.yml`:
```yaml
SMTP_USER: your-email@gmail.com
SMTP_PASS: your-gmail-app-password   # Generate at myaccount.google.com/apppasswords
FROM_EMAIL: your-email@gmail.com
```

---

## Running locally (without Docker)

### Prerequisites
- Node.js 20+
- PostgreSQL running locally

### Setup

```bash
# 1. Create databases
psql -U postgres -c "CREATE DATABASE user_db;"
psql -U postgres -c "CREATE DATABASE product_db;"
psql -U postgres -c "CREATE DATABASE order_db;"

# 2. User service
cd services/user-service
cp .env.example .env        # edit DATABASE_URL if needed
npm install
npx prisma migrate dev --name init
npm run dev

# 3. Product service (new terminal)
cd services/product-service
cp .env.example .env
npm install
npx prisma migrate dev --name init
node prisma/seed.js         # seed products
npm run dev

# 4. Order service (new terminal)
cd services/order-service
cp .env.example .env
npm install
npx prisma migrate dev --name init
npm run dev

# 5. Notification service (new terminal)
cd services/notification-service
cp .env.example .env
npm run dev

# 6. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # → http://localhost:5173
```

---

## API reference

### User service  :3001
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | — | Register, returns JWT |
| POST | /api/auth/login | — | Login, returns JWT |
| GET | /api/auth/profile | ✓ | Current user profile |

### Product service  :3002
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/products | — | List products (`?search=&category=&page=&limit=`) |
| GET | /api/products/categories | — | All distinct categories |
| GET | /api/products/:id | — | Single product |

### Order service  :3003
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/cart | ✓ | Get user's cart |
| POST | /api/cart/items | ✓ | Add item (`{ productId, quantity }`) |
| PUT | /api/cart/items/:id | ✓ | Update quantity (`{ quantity }`) |
| DELETE | /api/cart/items/:id | ✓ | Remove item |
| POST | /api/orders | ✓ | Place order from cart |
| GET | /api/orders | ✓ | List user's orders |
| GET | /api/orders/:id | ✓ | Single order |

### All services
| Path | Description |
|------|-------------|
| GET /health | Health check |
| GET /metrics | Prometheus metrics (Phase 3) |

---

## Phase 2 checklist (next steps)
- [ ] Provision 3 Oracle Cloud ARM VMs
- [ ] Install k3s server on control plane, join workers
- [ ] Build and push Docker images to a registry (GHCR or Docker Hub)
- [ ] Write Kubernetes manifests (Deployments, Services, PVCs, Ingress)
- [ ] Deploy to cluster and verify end-to-end traffic
