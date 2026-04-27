# QueueLess User Guide

QueueLess helps local food vendors reduce long lines by moving queues and orders into a simple digital token system.

Each vendor gets their own tenant space, so one QueueLess app can serve many vendors while keeping each vendor's menu, orders, and queue separate.

## Who It Is For

QueueLess is useful for:

- Street food vendors
- Small restaurants
- Cafes
- Food trucks
- College canteens
- Cloud kitchens with pickup counters
- Any local shop that handles walk-in food orders and long queues

## Main Idea

Instead of customers standing in a physical line, they scan a QR code, open the vendor's public page, place an order, and receive a token.

The vendor then manages orders from the admin dashboard and calls tokens when orders are ready.

## Tenant URLs

QueueLess uses a multi-tenant URL structure.

Platform pages:

```txt
http://localhost:3000
http://localhost:3000/login
http://localhost:3000/register
```

Vendor public page:

```txt
http://your-tenant.localhost:3000
```

Vendor admin pages:

```txt
http://your-tenant.localhost:3000/admin/dashboard
http://your-tenant.localhost:3000/admin/menu
http://your-tenant.localhost:3000/admin/orders
http://your-tenant.localhost:3000/admin/queue
http://your-tenant.localhost:3000/admin/display
```

In production, these become URLs like:

```txt
https://your-tenant.yourdomain.com
https://your-tenant.yourdomain.com/admin/dashboard
```

## Features

### 1. Multi-Tenant Vendor Spaces

Each vendor has a separate tenant.

Each tenant has its own:

- Public customer page
- Admin dashboard
- Menu
- Orders
- Queue tokens
- Display screen

This means one vendor's orders do not mix with another vendor's orders.

### 2. Vendor Login

Vendors can open:

```txt
http://localhost:3000/login
```

From there, they can choose their vendor tenant and enter the admin dashboard.

### 3. Vendor Registration

New vendors can open:

```txt
http://localhost:3000/register
```

They can create a new tenant by entering:

- Vendor name
- Tenant slug
- Owner name
- Owner email

After registration, QueueLess creates a separate MongoDB-backed tenant space for that vendor.

### 4. Public QR Customer Page

Each vendor has a public customer page.

Example:

```txt
http://your-tenant.localhost:3000
```

This is the page customers should open after scanning the vendor's QR code.

Customers can:

- See the vendor name
- Enter their name
- Choose an active menu item
- Place an order
- Receive a token number

Customers do not need to create an account.

### 5. Digital Token System

When a customer places an order, QueueLess generates a token.

Example:

```txt
A-046
```

Tokens are generated per vendor tenant, so each shop has its own token sequence.

### 6. Vendor Dashboard

The vendor dashboard gives the shop owner or staff a quick overview.

Dashboard URL:

```txt
http://your-tenant.localhost:3000/admin/dashboard
```

The dashboard shows:

- Orders today
- Live tokens
- Average wait time
- Tenant slug
- Active orders
- Order status
- Order total

Vendors can also call the next token from this page.

### 7. Queue Management

Queue page:

```txt
http://your-tenant.localhost:3000/admin/queue
```

This page shows the live queue for the current vendor.

Vendors can:

- See token position
- See customer names
- See estimated wait time
- See token status
- Call the next waiting token

### 8. Order Management

Orders page:

```txt
http://your-tenant.localhost:3000/admin/orders
```

Orders move through these statuses:

```txt
Pending -> Preparing -> Ready -> Completed
```

Vendors can click an order to advance it to the next status.

This helps the staff know what needs to be prepared, what is ready, and what is already completed.

### 9. Menu Management

Menu page:

```txt
http://your-tenant.localhost:3000/admin/menu
```

Vendors can:

- Add new menu items
- Set item price
- Set preparation time
- Pause unavailable items
- Activate paused items

Only active menu items appear on the public customer ordering page.

### 10. Pickup Display Screen

Display page:

```txt
http://your-tenant.localhost:3000/admin/display
```

This page is designed for a shop TV or counter display.

It shows:

- Vendor name
- Current token being served
- Upcoming tokens
- Token status

The vendor can also call the next token from this screen.

### 11. MongoDB Storage

QueueLess stores tenant data in MongoDB.

Stored data includes:

- Tenants
- Users
- Menu items
- Orders
- Queue tokens

The app uses `tenantId` on vendor-owned collections so data stays isolated between vendors.

### 12. Tenant Data Isolation

Every menu item, order, and queue token belongs to one tenant.

For example:

- Vendor A orders belong only to Vendor A
- Vendor B orders belong only to Vendor B

The app always loads and updates data based on the current tenant.

## Typical Vendor Workflow

### Morning Setup

1. Vendor opens their admin dashboard.
2. Vendor checks the menu.
3. Vendor pauses unavailable items.
4. Vendor keeps the display screen ready for the counter.

### Customer Ordering

1. Customer scans the vendor QR code.
2. Customer opens the vendor public page.
3. Customer selects an item.
4. Customer places the order.
5. Customer receives a token.

### Kitchen Workflow

1. Staff opens the order board.
2. Staff prepares pending orders.
3. Staff advances order status.
4. Staff marks orders ready.
5. Customer sees or hears their token.

### Queue Workflow

1. Staff opens the queue page or display page.
2. Staff clicks `Call next token`.
3. The next waiting token becomes ready.
4. Customer collects the order.

## Why Local Vendors Benefit

QueueLess helps vendors:

- Reduce crowding near the counter
- Avoid shouting customer names repeatedly
- Make order status clear
- Reduce confusion during peak hours
- Let customers wait nearby instead of standing in line
- Track orders and tokens in one place
- Keep each vendor's data separate

## Current App Scope

The current version includes:

- Multi-tenant subdomain routing
- MongoDB-backed tenant data
- Vendor login selector
- Vendor registration
- Customer ordering page
- Menu management
- Order board
- Queue management
- Pickup display
- Token generation
- Tenant-isolated data

Future improvements can include:

- Real authentication for owner and staff accounts
- Staff invite flow
- Customer phone OTP
- SMS or WhatsApp notifications
- Web push notifications
- Live WebSocket updates
- QR code generator
- Payment collection
- Analytics charts
- Custom vendor branding
- Production custom domains
