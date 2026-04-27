import { fail, ok } from "@/lib/api";
import { requireTenantSession } from "@/lib/api-auth";
import { callNextToken } from "@/services/tenant-service";

export const runtime = "nodejs";

export async function PATCH(request, { params }) {
  const { tenantSlug } = await params;
  const auth = requireTenantSession(request, tenantSlug);
  if (auth.error) return auth.error;

  try {
    const tenant = await callNextToken(tenantSlug);
    if (!tenant) return fail("Tenant not found", 404);
    return ok(tenant);
  } catch (error) {
    return fail(error.message, 500);
  }
}
