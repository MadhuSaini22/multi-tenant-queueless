import { NextResponse } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

export function GET(request) {
  const url = new URL(request.url);
  const protocol = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "") || "http";
  const host = request.headers.get("host") || url.host;
  const hostname = host.split(":")[0];
  const port = host.includes(":") ? `:${host.split(":")[1]}` : "";
  const platformHost = hostname.endsWith(".localhost") ? `localhost${port}` : host;

  const response = NextResponse.redirect(`${protocol}://${platformHost}/login`);
  response.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(0));
  return response;
}
