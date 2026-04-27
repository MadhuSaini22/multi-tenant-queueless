import { fail } from "@/lib/api";
import { connectDb } from "@/lib/db";
import Tenant from "@/models/Tenant";

export function resolveTenantSlug(request) {
  const explicit = request.headers.get("x-tenant-slug");
  const host = request.headers.get("host") || "";
  const hostname = host.split(":")[0];
  const subdomain = hostname.split(".").length > 2 ? hostname.split(".")[0] : "";

  if (explicit) return explicit;
  if (subdomain && !["www", "app"].includes(subdomain)) return subdomain;
  return "";
}

export async function requireTenant(request) {
  const slug = resolveTenantSlug(request);

  if (!slug) {
    return { error: fail("Tenant slug is required. Use x-tenant-slug or a vendor subdomain.", 400) };
  }

  await connectDb();
  const tenant = await Tenant.findOne({ slug, status: "active" }).lean();

  if (!tenant) {
    return { error: fail("Tenant not found", 404) };
  }

  return { tenant, tenantId: tenant._id.toString() };
}
