import jwt from "jsonwebtoken";
import { z } from "zod";
import { ok, fail, parseBody } from "@/lib/api";
import { connectDb } from "@/lib/db";
import { signAccessToken, signRefreshToken } from "@/lib/auth";
import User from "@/models/User";

export const runtime = "nodejs";

const schema = z.object({
  refreshToken: z.string().min(10),
});

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const parsed = parseBody(schema, body);
  if (parsed.error) return fail("Invalid refresh payload", 422, parsed.error);

  try {
    const payload = jwt.verify(parsed.data.refreshToken, process.env.JWT_REFRESH_SECRET || "dev-refresh-secret");
    await connectDb();
    const user = await User.findOne({ _id: payload.sub, tenantId: payload.tenantId });

    if (!user || user.tokenVersion !== payload.tokenVersion) {
      return fail("Invalid refresh token", 401);
    }

    return ok({
      accessToken: signAccessToken(user),
      refreshToken: signRefreshToken(user),
    });
  } catch {
    return fail("Invalid refresh token", 401);
  }
}
