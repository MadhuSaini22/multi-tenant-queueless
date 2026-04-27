import Link from "next/link";
import { headers } from "next/headers";
import TenantCards from "@/components/TenantCards";
import { listTenants } from "@/services/tenant-service";

function getBaseUrl(headerStore) {
  const host = headerStore.get("host") || "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") || "http";
  const [hostname, port] = host.split(":");
  const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
  const portPart = port ? `:${port}` : "";

  if (hostname === "localhost" || hostname.endsWith(".localhost") || isIpv4) {
    return { protocol: proto, host: `localhost${portPart}` };
  }

  const parts = hostname.split(".");
  const baseHost = parts.length > 2 ? parts.slice(1).join(".") : hostname;
  return { protocol: proto, host: `${baseHost}${portPart}` };
}

export default async function Home() {
  const baseUrl = getBaseUrl(await headers());
  const tenants = await listTenants();

  return (
    <main className="min-h-screen bg-[#f7f5ef]">
      <header className="border-b border-black/10">
        <div className="shell flex min-h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-[#176b5d] text-sm font-black text-white">QL</span>
            <span className="font-bold">QueueLess</span>
          </Link>
          <div className="flex gap-2">
            <Link className="btn-secondary" href="/login">Login</Link>
            <Link className="btn-primary" href="/register">Register vendor</Link>
          </div>
        </div>
      </header>

      <section className="shell grid min-h-[calc(100vh-4rem)] items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-[#176b5d]">Multi-tenant food queue SaaS</p>
          <h1 className="max-w-3xl text-5xl font-black leading-[1.02] tracking-normal text-[#1b1b18] sm:text-6xl">
            QueueLess keeps local counters moving.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-black/65">
            Vendors get isolated tenant URLs, QR ordering, live tokens, menu controls, and a simple order board. Customers scan a vendor QR code and join only that vendor&apos;s queue.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link className="btn-primary" href="/login">Open tenant login</Link>
            <Link className="btn-secondary" href="/register">Register vendor</Link>
          </div>
        </div>

        <TenantCards tenants={tenants} baseUrl={baseUrl} />
      </section>
    </main>
  );
}
