import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export default async function AdminGuard({ tenantSlug, children }) {
  const cookieStore = await cookies();
  const session = verifySession(cookieStore.get(SESSION_COOKIE)?.value);

  if (!session || session.tenantSlug !== tenantSlug) {
    redirect(`/login?tenant=${tenantSlug}`);
  }

  return children;
}
