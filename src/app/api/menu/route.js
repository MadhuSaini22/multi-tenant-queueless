import { z } from "zod";
import { ok, fail, parseBody } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import MenuItem from "@/models/MenuItem";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().min(2),
  description: z.string().optional().default(""),
  price: z.number().min(0),
  prepMinutes: z.number().int().min(1).default(8),
  active: z.boolean().optional().default(true),
});

export async function GET(request) {
  const auth = await requireAuth(request, ["Owner", "Staff"]);
  if (auth.error) return auth.error;

  const items = await MenuItem.find({ tenantId: auth.tenantId }).sort({ createdAt: -1 }).lean();
  return ok(items);
}

export async function POST(request) {
  const auth = await requireAuth(request, ["Owner"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = parseBody(schema, body);
  if (parsed.error) return fail("Invalid menu payload", 422, parsed.error);

  const item = await MenuItem.create({ ...parsed.data, tenantId: auth.tenantId });
  return ok(item, 201);
}
