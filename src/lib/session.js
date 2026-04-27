import jwt from "jsonwebtoken";

export const SESSION_COOKIE = "queueless_session";

export function signSession({ user, tenant }) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
    },
    process.env.JWT_ACCESS_SECRET || "dev-access-secret",
    { expiresIn: "8h" }
  );
}

export function verifySession(token) {
  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET || "dev-access-secret");
  } catch {
    return null;
  }
}
