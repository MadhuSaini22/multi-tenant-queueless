import { z } from "zod";
import { fail, ok, parseBody } from "@/lib/api";
import { loginTenantUser } from "@/services/tenant-service";
import { SESSION_COOKIE, signSession } from "@/lib/session";

export const runtime = "nodejs";

const schema = z.object({
  slug: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const parsed = parseBody(schema, body);
  if (parsed.error) return fail("Invalid login payload", 422, parsed.error);

  try {
    const result = await loginTenantUser(parsed.data);
    if (!result) return fail("Invalid vendor credentials", 401);

    const response = ok(result);
    response.cookies.set(SESSION_COOKIE, signSession(result), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });
    return response;
  } catch (error) {
    return fail(error.message, 500);
  }
}
