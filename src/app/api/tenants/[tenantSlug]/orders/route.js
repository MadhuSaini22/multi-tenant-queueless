import { z } from "zod";
import { fail, ok, parseBody } from "@/lib/api";
import { createOrder } from "@/services/tenant-service";

export const runtime = "nodejs";

const schema = z.object({
  customerName: z.string().optional().default("Guest"),
  menuItemId: z.string().min(1),
});

export async function POST(request, { params }) {
  const { tenantSlug } = await params;
  const body = await request.json().catch(() => null);
  const parsed = parseBody(schema, body);
  if (parsed.error) return fail("Invalid order payload", 422, parsed.error);

  try {
    const tenant = await createOrder(tenantSlug, parsed.data);
    if (!tenant) return fail("Tenant or menu item not found", 404);
    return ok(tenant, 201);
  } catch (error) {
    return fail(error.message, 500);
  }
}
