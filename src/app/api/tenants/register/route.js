import { z } from "zod";
import { fail, ok, parseBody } from "@/lib/api";
import { createTenant } from "@/services/tenant-service";
import { SESSION_COOKIE, sessionCookieOptions, signSession, signTenantHandoff } from "@/lib/session";

export const runtime = "nodejs";

const schema = z.object({
  vendorName: z.string().min(2),
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/),
  owner: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const parsed = parseBody(schema, body);
  if (parsed.error) return fail("Invalid tenant registration payload", 422, parsed.error);

  try {
    const result = await createTenant(parsed.data);
    if (result.exists) return fail("Tenant slug already exists", 409);

    const response = ok({
      tenant: result.tenant,
      user: result.user,
      handoffToken: signTenantHandoff(result),
    }, 201);
    response.cookies.set(SESSION_COOKIE, signSession(result), sessionCookieOptions());
    return response;
  } catch (error) {
    return fail(error.message, 500);
  }
}
