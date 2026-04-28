import { NextResponse } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions, signSession, verifyTenantHandoff } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  const protocol = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "") || "http";
  const tenantOrigin = `${protocol}://${host}`;
  const token = url.searchParams.get("token");
  const session = verifyTenantHandoff(token);

  if (!session) {
    return NextResponse.redirect(new URL("/login?expired=1", tenantOrigin));
  }

  const response = NextResponse.redirect(new URL("/admin/dashboard", tenantOrigin));
  response.cookies.set(SESSION_COOKIE, signSession(session), sessionCookieOptions());
  return response;
}
