# QueueLess Architecture

## Project Shape

This project keeps frontend and backend in one Next.js app:

- `src/app` - App Router pages and API route handlers
- `src/app/[tenantSlug]/vendor/*` - internal tenant admin pages
- `src/app/shop/[tenantSlug]` - internal tenant public QR/customer page
- `src/app/api/*` - REST API handlers
- `src/models/*` - MongoDB/Mongoose schemas
- `src/lib/*` - database, auth, tenant, and response helpers
- `src/proxy.js` - subdomain/path tenant resolver for requests

## Multi-Tenancy

QueueLess uses a shared MongoDB database with tenant-based data segregation. Every tenant-owned collection includes `tenantId`, and API queries always filter by that value.

Tenant context can come from:

- `x-tenant-slug: my-shop`
- `my-shop.localhost:3000`
- `my-shop.yourdomain.com`
- compatibility routes such as `/shop/my-shop`

Preferred URL structure:

- Platform marketing/login: `yourdomain.com`, `yourdomain.com/login`
- Tenant public page: `tenant.yourdomain.com`
- Tenant admin pages: `tenant.yourdomain.com/admin/dashboard`
- Tenant display screen: `tenant.yourdomain.com/admin/display`

Production DNS needs a wildcard record such as `*.yourdomain.com` pointing at the app host.

Key files:

- `src/proxy.js`
- `src/lib/tenant.js`
- `src/lib/auth.js`

Tenant resolver snippet:

```js
export function resolveTenantSlug(request) {
  const explicit = request.headers.get("x-tenant-slug");
  const host = request.headers.get("host") || "";
  const hostname = host.split(":")[0];
  const subdomain = hostname.endsWith(".localhost")
    ? hostname.replace(".localhost", "")
    : hostname.split(".").length > 2 ? hostname.split(".")[0] : "";

  if (explicit) return explicit;
  if (subdomain && !["www", "app"].includes(subdomain)) return subdomain;
  return "";
}
```

## Database Schema

Collections:

- `tenants`: vendor account, slug, plan, token settings
- `users`: owner/staff users with `tenantId`, role, password hash
- `customers`: optional customer phone/name records with `tenantId`
- `menuitems`: vendor menu with `tenantId`, price, prep minutes, active status
- `orders`: order items, total, status, customer fields, `tenantId`
- `queuetokens`: token number/label, status, wait estimate, `tenantId`

Important indexes:

- `users`: `{ tenantId: 1, email: 1 }`
- `menuitems`: `{ tenantId: 1, name: 1 }`
- `queuetokens`: `{ tenantId: 1, tokenNumber: 1 }`
- `orders`: `{ tenantId: 1, status: 1, createdAt: 1 }`

## Auth Flow

1. `POST /api/auth/register` creates a tenant and Owner user.
2. `POST /api/auth/login` returns access and refresh tokens.
3. Vendor APIs use `Authorization: Bearer <accessToken>`.
4. `POST /api/auth/refresh` rotates a short-lived access token.
5. Customer ordering is guest-friendly and uses tenant context instead of login.

Auth middleware snippet:

```js
export async function requireAuth(request, roles = []) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  const user = await User.findOne({ _id: payload.sub, tenantId: payload.tenantId });

  if (roles.length && !roles.includes(user.role)) {
    return { error: fail("Insufficient permissions", 403) };
  }

  return { user, tenantId: user.tenantId.toString() };
}
```

## API Endpoints

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create tenant and owner |
| POST | `/api/auth/login` | Public | Login vendor user |
| POST | `/api/auth/refresh` | Public | Refresh access token |
| GET | `/api/menu` | Owner/Staff | List tenant menu |
| POST | `/api/menu` | Owner | Create menu item |
| GET | `/api/orders` | Owner/Staff | List tenant orders |
| POST | `/api/orders` | Public tenant context | Create customer order and token |
| PATCH | `/api/queue/next` | Owner/Staff | Mark next token ready |

Queue logic snippet:

```js
const openTokens = await QueueToken.countDocuments({
  tenantId,
  status: { $in: ["Pending", "Preparing"] },
});
const latestToken = await QueueToken.findOne({ tenantId }).sort({ tokenNumber: -1 });
const nextNumber = (latestToken?.tokenNumber || 0) + 1;
const estimatedWaitMinutes = openTokens * averagePrepMinutes;
```

For high-volume production counters, replace this simple counter with an atomic per-tenant sequence collection or MongoDB transaction.
