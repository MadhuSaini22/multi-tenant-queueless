export default function TenantCards({ tenants, baseUrl }) {
  if (!tenants.length) {
    return (
      <div className="panel p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#176b5d]">No tenants yet</p>
        <h2 className="mt-3 text-2xl font-black">Create your first vendor</h2>
        <p className="mt-2 text-black/60">
          Once you register a vendor, its public customer page and private admin dashboard will appear here.
        </p>
        <a href="/register" className="btn-primary mt-5">Register vendor</a>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {tenants.map((tenant) => {
        const publicUrl = `${baseUrl.protocol}://${tenant.slug}.${baseUrl.host}`;
        const adminUrl = `${publicUrl}/admin/dashboard`;

        return (
          <article key={tenant.slug} className="panel p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-black">{tenant.vendorName}</h2>
                <p className="mt-1 font-mono text-sm text-[#176b5d]">{tenant.slug}.{baseUrl.host}</p>
                <p className="mt-3 text-sm text-black/55">{tenant.ordersCount} orders, {tenant.activeMenuCount} active menu items.</p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">Tenant</span>
            </div>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <a href={adminUrl} className="btn-primary">Admin dashboard</a>
              <a href={publicUrl} className="btn-secondary">Public customer page</a>
            </div>
          </article>
        );
      })}
    </div>
  );
}
