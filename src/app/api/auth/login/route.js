import { z } from "zod";
import { ok, fail, parseBody } from "@/lib/api";
import { connectDb } from "@/lib/db";
import { signAccessToken, signRefreshToken, verifyPassword } from "@/lib/auth";
import Tenant from "@/models/Tenant";
import User from "@/models/User";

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

  await connectDb();
  const tenant = await Tenant.findOne({ slug: parsed.data.slug, status: "active" }).lean();
  if (!tenant) return fail("Invalid credentials", 401);

  const user = await User.findOne({ tenantId: tenant._id, email: parsed.data.email });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return fail("Invalid credentials", 401);
  }

  return ok({
    tenant: { id: tenant._id, name: tenant.name, slug: tenant.slug },
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
  });
}
