import { z } from "zod";
import { ok, fail, parseBody } from "@/lib/api";
import { connectDb } from "@/lib/db";
import { hashPassword, signAccessToken, signRefreshToken } from "@/lib/auth";
import Tenant from "@/models/Tenant";
import User from "@/models/User";

export const runtime = "nodejs";

const schema = z.object({
  vendorName: z.string().min(2),
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/),
  ownerName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const parsed = parseBody(schema, body);
  if (parsed.error) return fail("Invalid registration payload", 422, parsed.error);

  await connectDb();
  const existing = await Tenant.findOne({ slug: parsed.data.slug }).lean();
  if (existing) return fail("Tenant slug already exists", 409);

  const tenant = await Tenant.create({
    name: parsed.data.vendorName,
    slug: parsed.data.slug,
  });

  const user = await User.create({
    tenantId: tenant._id,
    name: parsed.data.ownerName,
    email: parsed.data.email,
    passwordHash: await hashPassword(parsed.data.password),
    role: "Owner",
  });

  return ok(
    {
      tenant: { id: tenant._id, name: tenant.name, slug: tenant.slug },
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      accessToken: signAccessToken(user),
      refreshToken: signRefreshToken(user),
    },
    201
  );
}
