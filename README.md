# QueueLess

QueueLess is a basic multi-tenant queue and order management SaaS for local food vendors.

It is built as a single JavaScript Next.js App Router application with TailwindCSS. The backend is implemented with Next.js route handlers so frontend and backend live together in one deployable app. MongoDB is modeled with shared-database, tenantId-based isolation.

## Working MongoDB Flow

The visible app reads and writes data through MongoDB-backed API routes. Start from `/register` to create your first vendor tenant.

- `http://localhost:3000` - QueueLess platform home
- `http://localhost:3000/login` - choose an existing tenant
- `http://localhost:3000/register` - create a new vendor tenant in MongoDB
- `http://your-tenant.localhost:3000` - tenant public QR/customer page
- `http://your-tenant.localhost:3000/admin/dashboard` - private tenant admin dashboard
- `http://your-tenant.localhost:3000/admin/menu` - tenant menu management
- `http://your-tenant.localhost:3000/admin/orders` - tenant order board
- `http://your-tenant.localhost:3000/admin/queue` - tenant live queue
- `http://your-tenant.localhost:3000/admin/display` - tenant shop TV display

The preferred product URL shape is subdomain-first. Public pages live at `tenant.yourdomain.com`; private admin pages live under `tenant.yourdomain.com/admin/*`.

## Backend

Core API routes:

- `GET /api/tenants`
- `POST /api/tenants/register`
- `GET /api/tenants/[tenantSlug]`
- `POST /api/tenants/[tenantSlug]/menu`
- `PATCH /api/tenants/[tenantSlug]/menu/[itemId]`
- `POST /api/tenants/[tenantSlug]/orders`
- `PATCH /api/tenants/[tenantSlug]/orders/[orderId]`
- `PATCH /api/tenants/[tenantSlug]/queue/next`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `GET /api/menu`
- `POST /api/menu`
- `GET /api/orders`
- `POST /api/orders`
- `PATCH /api/queue/next`

Tenant context is resolved from `x-tenant-slug`, `/shop/[tenantSlug]`, or a vendor subdomain such as `vendor1.app.com`.

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Register a vendor, log in with that vendor owner account, then try:

- clicking `Call next token`
- advancing orders
- adding or pausing menu items
- placing a customer order from `http://your-tenant.localhost:3000`
- creating another vendor and confirming each tenant has isolated data

For Mongo-backed API testing, set MongoDB/JWT values in `.env.local` and see [docs/TESTING.md](docs/TESTING.md).

## Deployment

Recommended production split:

- Vercel for the Next.js frontend and API route handlers.
- MongoDB Atlas for the database.
- Render/Railway/Fly.io for a future dedicated Socket.io worker if true WebSocket queue updates are needed.

The current app uses REST endpoints and display-friendly pages. Add Socket.io or server-sent events when you are ready for live multi-device queue sync.
