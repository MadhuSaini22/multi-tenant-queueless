import jwt from "jsonwebtoken";

export const SESSION_COOKIE = "queueless_session";

function sessionPayload({ user, tenant }) {
  return {
    sub: user.id,
    email: user.email,
    role: user.role,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
  };
}

export function sessionCookieOptions(maxAge = 60 * 60 * 8) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export function signSession(input) {
  const payload = input.user && input.tenant
    ? sessionPayload(input)
    : {
        sub: input.sub,
        email: input.email,
        role: input.role,
        tenantId: input.tenantId,
        tenantSlug: input.tenantSlug,
      };

  return jwt.sign(
    payload,
    process.env.JWT_ACCESS_SECRET || "dev-access-secret",
    { expiresIn: "8h" }
  );
}

export function signTenantHandoff(input) {
  return jwt.sign(
    sessionPayload(input),
    process.env.JWT_ACCESS_SECRET || "dev-access-secret",
    { expiresIn: "90s" }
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

export function verifyTenantHandoff(token) {
  return verifySession(token);
}
