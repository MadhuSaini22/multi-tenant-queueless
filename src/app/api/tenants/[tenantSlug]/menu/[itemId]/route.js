import { fail, ok } from "@/lib/api";
import { requireTenantSession } from "@/lib/api-auth";
import { toggleMenuItem } from "@/services/tenant-service";

export const runtime = "nodejs";

export async function PATCH(request, { params }) {
  const { tenantSlug, itemId } = await params;
  const auth = requireTenantSession(request, tenantSlug);
  if (auth.error) return auth.error;

  try {
    const tenant = await toggleMenuItem(tenantSlug, itemId);
    if (!tenant) return fail("Tenant or menu item not found", 404);
    return ok(tenant);
  } catch (error) {
    return fail(error.message, 500);
  }
}
