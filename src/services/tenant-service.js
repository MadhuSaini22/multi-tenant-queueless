import { connectDb } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth";
import MenuItem from "@/models/MenuItem";
import Order from "@/models/Order";
import QueueToken from "@/models/QueueToken";
import Tenant from "@/models/Tenant";
import User from "@/models/User";

function tenantPublic(tenant) {
  return {
    id: tenant._id.toString(),
    slug: tenant.slug,
    vendorName: tenant.name,
    tokenPrefix: tenant.settings?.tokenPrefix || tenant.slug.slice(0, 1).toUpperCase(),
    averagePrepMinutes: tenant.settings?.averagePrepMinutes || 6,
  };
}

function menuPublic(item) {
  return {
    id: item._id.toString(),
    name: item.name,
    description: item.description,
    price: item.price,
    prepMinutes: item.prepMinutes,
    active: item.active,
  };
}

function orderPublic(order, token) {
  return {
    id: order._id.toString(),
    token: token?.tokenLabel || "--",
    customer: order.customerName,
    items: order.items,
    total: order.total,
    status: order.status,
    createdAt: new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    estimatedWaitMinutes: token?.estimatedWaitMinutes || 0,
  };
}

export async function listTenants() {
  await connectDb();
  const tenants = await Tenant.find({ status: "active" }).sort({ createdAt: 1 }).lean();
  const summaries = [];

  for (const tenant of tenants) {
    const [ordersCount, activeMenuCount, owner] = await Promise.all([
      Order.countDocuments({ tenantId: tenant._id }),
      MenuItem.countDocuments({ tenantId: tenant._id, active: true }),
      User.findOne({ tenantId: tenant._id, role: "Owner" }).select("email").lean(),
    ]);
    summaries.push({
      ...tenantPublic(tenant),
      ownerEmail: owner?.email || "",
      ordersCount,
      activeMenuCount,
    });
  }

  return summaries;
}

export async function getTenantBySlug(slug) {
  await connectDb();
  const tenant = await Tenant.findOne({ slug, status: "active" }).lean();
  if (!tenant) return null;

  const [menuItems, orders, tokens] = await Promise.all([
    MenuItem.find({ tenantId: tenant._id }).sort({ createdAt: 1 }).lean(),
    Order.find({ tenantId: tenant._id }).sort({ createdAt: 1 }).lean(),
    QueueToken.find({ tenantId: tenant._id }).lean(),
  ]);

  const tokenByOrderId = new Map(tokens.map((token) => [token.orderId.toString(), token]));

  return {
    ...tenantPublic(tenant),
    menuItems: menuItems.map(menuPublic),
    orders: orders.map((order) => orderPublic(order, tokenByOrderId.get(order._id.toString()))),
  };
}

export async function createTenant(data) {
  await connectDb();
  const existing = await Tenant.findOne({ slug: data.slug });
  if (existing) return { exists: true, tenant: tenantPublic(existing) };

  const tenant = await Tenant.create({
    name: data.vendorName,
    slug: data.slug,
    settings: {
      tokenPrefix: data.slug.slice(0, 1).toUpperCase(),
      averagePrepMinutes: 6,
    },
  });

  const ownerUser = await User.create({
    tenantId: tenant._id,
    name: data.owner,
    email: data.email,
    passwordHash: await hashPassword(data.password),
    role: "Owner",
  });

  await MenuItem.insertMany([
    { tenantId: tenant._id, name: "Signature Item", price: 99, prepMinutes: 8, active: true },
    { tenantId: tenant._id, name: "Cold Drink", price: 45, prepMinutes: 2, active: true },
  ]);

  return {
    exists: false,
    tenant: tenantPublic(tenant),
    user: {
      id: ownerUser._id.toString(),
      name: ownerUser.name,
      email: ownerUser.email,
      role: ownerUser.role,
    },
  };
}

export async function createMenuItem(slug, data) {
  const tenant = await Tenant.findOne({ slug, status: "active" });
  if (!tenant) return null;
  await MenuItem.create({ tenantId: tenant._id, ...data });
  return getTenantBySlug(slug);
}

export async function toggleMenuItem(slug, itemId) {
  const tenant = await Tenant.findOne({ slug, status: "active" });
  if (!tenant) return null;
  const item = await MenuItem.findOne({ _id: itemId, tenantId: tenant._id });
  if (!item) return null;
  item.active = !item.active;
  await item.save();
  return getTenantBySlug(slug);
}

export async function createOrder(slug, data) {
  const tenant = await Tenant.findOne({ slug, status: "active" });
  if (!tenant) return null;

  const menuItem = await MenuItem.findOne({ _id: data.menuItemId, tenantId: tenant._id, active: true }).lean();
  if (!menuItem) return null;

  const openTokens = await QueueToken.countDocuments({
    tenantId: tenant._id,
    status: { $in: ["Pending", "Preparing"] },
  });
  const latestToken = await QueueToken.findOne({ tenantId: tenant._id }).sort({ tokenNumber: -1 }).lean();
  const tokenNumber = (latestToken?.tokenNumber || 0) + 1;
  const tokenLabel = `${tenant.settings?.tokenPrefix || "A"}-${String(tokenNumber).padStart(3, "0")}`;

  const order = await Order.create({
    tenantId: tenant._id,
    customerName: data.customerName || "Guest",
    items: [{ menuItemId: menuItem._id, name: menuItem.name, quantity: 1, price: menuItem.price }],
    total: menuItem.price,
    status: "Pending",
  });

  await QueueToken.create({
    tenantId: tenant._id,
    orderId: order._id,
    tokenNumber,
    tokenLabel,
    status: "Pending",
    estimatedWaitMinutes: openTokens * (tenant.settings?.averagePrepMinutes || 6),
  });

  return getTenantBySlug(slug);
}

export async function advanceOrder(slug, orderId) {
  const tenant = await Tenant.findOne({ slug, status: "active" });
  if (!tenant) return null;
  const order = await Order.findOne({ _id: orderId, tenantId: tenant._id });
  if (!order) return null;

  const statuses = ["Pending", "Preparing", "Ready", "Completed"];
  order.status = statuses[Math.min(statuses.indexOf(order.status) + 1, statuses.length - 1)];
  await order.save();
  await QueueToken.updateOne({ tenantId: tenant._id, orderId: order._id }, { status: order.status });
  return getTenantBySlug(slug);
}

export async function callNextToken(slug) {
  const tenant = await Tenant.findOne({ slug, status: "active" });
  if (!tenant) return null;

  const next = await QueueToken.findOneAndUpdate(
    { tenantId: tenant._id, status: { $in: ["Pending", "Preparing"] } },
    { status: "Ready", calledAt: new Date() },
    { returnDocument: "after", sort: { createdAt: 1 } }
  );

  if (next) {
    await Order.updateOne({ _id: next.orderId, tenantId: tenant._id }, { status: "Ready" });
  }

  return getTenantBySlug(slug);
}

export async function loginTenantUser({ slug, email, password }) {
  await connectDb();
  const tenant = await Tenant.findOne({ slug, status: "active" });
  if (!tenant) return null;

  const user = await User.findOne({ tenantId: tenant._id, email: email.toLowerCase() });
  if (!user || !(await verifyPassword(password, user.passwordHash))) return null;

  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    },
    tenant: tenantPublic(tenant),
  };
}
