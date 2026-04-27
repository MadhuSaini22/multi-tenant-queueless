import { z } from "zod";
import { fail, ok, parseBody } from "@/lib/api";
import { requireTenantSession } from "@/lib/api-auth";
import { createMenuItem } from "@/services/tenant-service";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().min(2),
  price: z.number().min(0),
  prepMinutes: z.number().int().min(1),
  active: z.boolean().optional().default(true),
});

export async function POST(request, { params }) {
  const { tenantSlug } = await params;
  const auth = requireTenantSession(request, tenantSlug);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = parseBody(schema, body);
  if (parsed.error) return fail("Invalid menu item payload", 422, parsed.error);

  try {
    const tenant = await createMenuItem(tenantSlug, parsed.data);
    if (!tenant) return fail("Tenant not found", 404);
    return ok(tenant, 201);
  } catch (error) {
    return fail(error.message, 500);
  }
}
