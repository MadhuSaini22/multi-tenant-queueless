import { fail, ok } from "@/lib/api";
import { requireTenantSession } from "@/lib/api-auth";
import { advanceOrder } from "@/services/tenant-service";

export const runtime = "nodejs";

export async function PATCH(request, { params }) {
  const { tenantSlug, orderId } = await params;
  const auth = requireTenantSession(request, tenantSlug);
  if (auth.error) return auth.error;

  try {
    const tenant = await advanceOrder(tenantSlug, orderId);
    if (!tenant) return fail("Tenant or order not found", 404);
    return ok(tenant);
  } catch (error) {
    return fail(error.message, 500);
  }
}
