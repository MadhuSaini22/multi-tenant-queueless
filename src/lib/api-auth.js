import { fail } from "@/lib/api";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export function requireTenantSession(request, tenantSlug) {
  const cookie = request.cookies.get(SESSION_COOKIE)?.value;
  const session = verifySession(cookie);

  if (!session || session.tenantSlug !== tenantSlug) {
    return { error: fail("Unauthorized for this tenant", 401) };
  }

  return { session };
}
