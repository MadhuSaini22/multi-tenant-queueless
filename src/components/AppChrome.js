"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGlobalLoader } from "@/components/GlobalLoaderProvider";
import { isTenantHost, platformUrl, tenantUrl } from "@/lib/tenant-url";

const nav = [
  ["Dashboard", "dashboard"],
  ["Queue", "queue"],
  ["Orders", "orders"],
  ["Menu", "menu"],
  ["Display", "display"],
];

export default function AppChrome({ children, tenant }) {
  const pathname = usePathname();
  const slug = tenant?.slug || "";
  const tenantHost = isTenantHost(slug);
  const loader = useGlobalLoader();

  async function logout() {
    loader.start();
    try {
      await fetch("/api/tenants/logout", { method: "POST" });
      localStorage.removeItem("queueless-session");
      window.location.href = platformUrl("/login");
    } finally {
      loader.stop();
    }
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-black/10 bg-[#f7f5ef]/95 backdrop-blur">
        <div className="shell flex min-h-16 items-center justify-between gap-4">
          <a href={tenantHost ? "/" : platformUrl("/")} className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-[#176b5d] text-sm font-black text-white">
              QL
            </span>
            <span>
              <span className="block text-sm font-bold leading-4">QueueLess</span>
              <span className="block text-xs text-black/55">{tenantHost ? "Public page" : "Platform"}</span>
            </span>
          </a>
          <nav className="hidden items-center gap-1 lg:flex">
            {nav.map(([label, route]) => {
              const href = tenantHost ? `/admin/${route}` : `/${slug}/vendor/${route}`;
              const active = pathname === href || pathname === `/${slug}/vendor/${route}`;
              return (
                <Link key={href} href={href} className={`rounded-md px-3 py-2 text-sm font-medium transition ${active ? "bg-[#176b5d] text-white" : "text-black/65 hover:bg-black/[0.04] hover:text-black"}`}>
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <a href={platformUrl("/login")} className="hidden rounded-md border border-black/10 px-3 py-2 text-sm font-semibold sm:inline-flex">
              Switch tenant
            </a>
            <a href={tenantUrl(slug, "/")} className="btn-secondary hidden sm:inline-flex">
              Public page
            </a>
            <button onClick={logout} className="btn-primary">
              Logout
            </button>
          </div>
        </div>
        <div className="shell flex items-center justify-between gap-3 border-t border-black/5 py-2 text-xs text-black/60">
          <span>
            Tenant host: <strong className="font-mono text-black">{slug}.localhost:3000</strong>
          </span>
          <span className="truncate">{tenant?.vendorName || "Unknown vendor"}</span>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
