import { ok } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

export async function POST() {
  const response = ok({ signedOut: true });
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
