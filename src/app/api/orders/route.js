import { z } from "zod";
import { ok, fail, parseBody } from "@/lib/api";
import { connectDb } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { requireTenant } from "@/lib/tenant";
import Order from "@/models/Order";
import QueueToken from "@/models/QueueToken";

export const runtime = "nodejs";

const itemSchema = z.object({
  menuItemId: z.string().optional(),
  name: z.string().min(2),
  quantity: z.number().int().min(1),
  price: z.number().min(0),
});

const schema = z.object({
  customerName: z.string().optional().default("Guest"),
  phone: z.string().optional().default(""),
  items: z.array(itemSchema).min(1),
});

function tokenLabel(prefix, number) {
  return `${prefix}-${String(number).padStart(3, "0")}`;
}

export async function GET(request) {
  const auth = await requireAuth(request, ["Owner", "Staff"]);
  if (auth.error) return auth.error;

  const orders = await Order.find({ tenantId: auth.tenantId }).sort({ createdAt: -1 }).limit(100).lean();
  return ok(orders);
}

export async function POST(request) {
  const tenantResult = await requireTenant(request);
  if (tenantResult.error) return tenantResult.error;

  const body = await request.json().catch(() => null);
  const parsed = parseBody(schema, body);
  if (parsed.error) return fail("Invalid order payload", 422, parsed.error);

  await connectDb();
  const total = parsed.data.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const openTokens = await QueueToken.countDocuments({
    tenantId: tenantResult.tenantId,
    status: { $in: ["Pending", "Preparing"] },
  });
  const latestToken = await QueueToken.findOne({ tenantId: tenantResult.tenantId }).sort({ tokenNumber: -1 }).lean();
  const nextNumber = (latestToken?.tokenNumber || 0) + 1;
  const estimatedWaitMinutes = openTokens * (tenantResult.tenant.settings?.averagePrepMinutes || 8);

  const order = await Order.create({
    tenantId: tenantResult.tenantId,
    customerName: parsed.data.customerName,
    phone: parsed.data.phone,
    items: parsed.data.items,
    total,
  });

  const queueToken = await QueueToken.create({
    tenantId: tenantResult.tenantId,
    orderId: order._id,
    tokenNumber: nextNumber,
    tokenLabel: tokenLabel(tenantResult.tenant.settings?.tokenPrefix || "A", nextNumber),
    estimatedWaitMinutes,
  });

  return ok({ order, queueToken }, 201);
}
