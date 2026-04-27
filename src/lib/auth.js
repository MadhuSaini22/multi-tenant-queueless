import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { fail } from "@/lib/api";
import { connectDb } from "@/lib/db";
import User from "@/models/User";

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

export function signAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), tenantId: user.tenantId.toString(), role: user.role },
    process.env.JWT_ACCESS_SECRET || "dev-access-secret",
    { expiresIn: "15m" }
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), tenantId: user.tenantId.toString(), tokenVersion: user.tokenVersion },
    process.env.JWT_REFRESH_SECRET || "dev-refresh-secret",
    { expiresIn: "7d" }
  );
}

export async function requireAuth(request, roles = []) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    return { error: fail("Missing bearer token", 401) };
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET || "dev-access-secret");
    await connectDb();
    const user = await User.findOne({ _id: payload.sub, tenantId: payload.tenantId }).lean();

    if (!user) {
      return { error: fail("User no longer exists", 401) };
    }

    if (roles.length && !roles.includes(user.role)) {
      return { error: fail("Insufficient permissions", 403) };
    }

    return { user, tenantId: user.tenantId.toString() };
  } catch {
    return { error: fail("Invalid or expired token", 401) };
  }
}
