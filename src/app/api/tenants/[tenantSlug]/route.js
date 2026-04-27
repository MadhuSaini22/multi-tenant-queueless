import { fail, ok } from "@/lib/api";
import { getTenantBySlug } from "@/services/tenant-service";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const { tenantSlug } = await params;

  try {
    const tenant = await getTenantBySlug(tenantSlug);
    if (!tenant) return fail("Tenant not found", 404);
    return ok(tenant);
  } catch (error) {
    return fail(error.message, 500);
  }
}
