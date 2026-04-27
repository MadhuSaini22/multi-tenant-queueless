# QueueLess Testing Guide

## 1. Install and Run

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## 2. Visual Pages

Check these routes:

- `http://localhost:3000/`
- `http://localhost:3000/login`
- `http://localhost:3000/register`
- `http://your-tenant.localhost:3000/`
- `http://your-tenant.localhost:3000/admin/dashboard`
- `http://your-tenant.localhost:3000/admin/menu`
- `http://your-tenant.localhost:3000/admin/orders`
- `http://your-tenant.localhost:3000/admin/queue`
- `http://your-tenant.localhost:3000/admin/display`

The visible UI uses MongoDB through `/api/tenants/*`. Register a tenant first if the database is empty.

## 3. Interactive Multi-Tenant Checks

1. Open `/register` and create a vendor.
2. Log in with that vendor owner email and password.
3. Confirm the URL is `http://your-tenant.localhost:3000/admin/dashboard`.
4. Click `Call next token` and confirm a pending/preparing order becomes `Ready`.
5. Open `/admin/menu`, add an item, and pause/activate an existing item.
6. Open `http://your-tenant.localhost:3000`, place an order, then return to `/admin/dashboard`.
7. Register a second vendor and confirm its orders/menu are separate.

## 4. MongoDB Setup

Use local MongoDB or MongoDB Atlas, then update `.env.local`:

```bash
MONGODB_URI=mongodb://127.0.0.1:27017/queueless
MONGODB_DB=queueless
JWT_ACCESS_SECRET=local-access-secret
JWT_REFRESH_SECRET=local-refresh-secret
```

Restart `npm run dev` after changing environment variables.

## 5. API Smoke Test

List visible tenants:

```bash
curl http://localhost:3000/api/tenants
```

Read one tenant with isolated menu and orders:

```bash
curl http://localhost:3000/api/tenants/my-shop
```

Call the next token:

```bash
curl -X PATCH http://localhost:3000/api/tenants/my-shop/queue/next
```

The older JWT-protected API routes are still available for the production-style auth flow.

Register a vendor tenant:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"vendorName":"My Shop","slug":"my-shop","ownerName":"Madhu","email":"owner@example.com","password":"change-me-123"}'
```

Login and copy the `accessToken`:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"slug":"my-shop","email":"owner@example.com","password":"change-me-123"}'
```

Create a menu item:

```bash
curl -X POST http://localhost:3000/api/menu \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ACCESS_TOKEN_HERE" \
  -d '{"name":"Paneer Kathi Roll","description":"Fresh roll","price":120,"prepMinutes":8,"active":true}'
```

Create a customer order using tenant context:

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -H "x-tenant-slug: my-shop" \
  -d '{"customerName":"Ravi","phone":"9999999999","items":[{"name":"Paneer Kathi Roll","quantity":2,"price":120}]}'
```

Call the next token:

```bash
curl -X PATCH http://localhost:3000/api/queue/next \
  -H "Authorization: Bearer ACCESS_TOKEN_HERE"
```

## 6. Architecture Notes

Multi-tenancy uses a shared database with `tenantId` on tenant-owned collections:

- `tenants`
- `users`
- `customers`
- `menuitems`
- `orders`
- `queuetokens`

Auth flow:

1. Vendor registers and creates a tenant plus an Owner user.
2. Login returns access and refresh tokens.
3. Vendor APIs require `Authorization: Bearer <accessToken>`.
4. Customer order creation does not require login, but does require tenant context from `x-tenant-slug`, subdomain, or QR route.

Security included:

- Tenant-scoped database queries.
- Role checks for Owner and Staff.
- JWT access and refresh tokens.
- Zod input validation.

Production additions to consider:

- Atomic tenant counters for token generation under high concurrency.
- Rate limiting at Vercel/Edge or API middleware.
- Web Push/SMS notifications.
- Socket.io or server-sent events for real-time queue updates.
- Staff invite flow and OTP customer verification.
