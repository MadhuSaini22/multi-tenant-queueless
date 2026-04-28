"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AppChrome from "@/components/AppChrome";
import { useGlobalLoader } from "@/components/GlobalLoaderProvider";
import StatusBadge from "@/components/StatusBadge";
import { tenantUrl } from "@/lib/tenant-url";

const statusOrder = ["Pending", "Preparing", "Ready", "Completed"];

function itemSummary(order) {
  return order.items.map((item) => `${item.quantity} x ${item.name}`).join(", ");
}

function nextToken(tenant) {
  const last = tenant.orders.reduce((max, order) => {
    const number = Number(order.token.split("-")[1] || 0);
    return Math.max(max, number);
  }, 0);
  return `${tenant.tokenPrefix}-${String(last + 1).padStart(3, "0")}`;
}

function getMetrics(tenant) {
  const live = tenant.orders.filter((order) => order.status !== "Completed");
  const ready = tenant.orders.filter((order) => order.status === "Ready");
  const avgWait = Math.max(tenant.averagePrepMinutes, live.filter((order) => ["Pending", "Preparing"].includes(order.status)).length * tenant.averagePrepMinutes);
  return [
    { label: "Orders today", value: String(tenant.orders.length), change: `${ready.length} ready` },
    { label: "Live tokens", value: String(live.length), change: `${live.filter((order) => order.status === "Pending").length} waiting` },
    { label: "Avg wait", value: `${avgWait}m`, change: `${tenant.averagePrepMinutes}m/item` },
    { label: "Tenant slug", value: tenant.slug, change: "URL isolated" },
  ];
}

async function api(path, options, loader) {
  loader?.start();
  try {
    const response = await fetch(path, {
      headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
      ...options,
    });
    const payload = await response.json();
    if (!response.ok || !payload.ok) {
      throw new Error(payload.error || "Request failed");
    }
    return payload.data;
  } finally {
    loader?.stop();
  }
}

function useTenantState(tenantSlug) {
  const loader = useGlobalLoader();
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      setTenant(await api(`/api/tenants/${tenantSlug}`, undefined, loader));
    } catch (requestError) {
      setError(requestError.message);
      setTenant(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    api(`/api/tenants/${tenantSlug}`, undefined, loader)
      .then((data) => {
        if (!active) return;
        setTenant(data);
        setError("");
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.message);
        setTenant(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tenantSlug, loader]);

  return { tenant, setTenant, loading, error, refresh };
}

export function LoginPage({ initialTenant = "" }) {
  const loader = useGlobalLoader();
  const [tenants, setTenants] = useState([]);
  const [selected, setSelected] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/tenants", undefined, loader)
      .then((data) => {
        const initialTenantRecord = data.find((tenant) => tenant.slug === initialTenant) || data[0];
        setTenants(data);
        setSelected(initialTenantRecord?.slug || "");
        setEmail(initialTenantRecord?.ownerEmail || "");
      })
      .catch((requestError) => setError(requestError.message));
  }, [initialTenant, loader]);

  async function login(slug = selected) {
    setError("");
    try {
      const result = await api("/api/tenants/login", {
        method: "POST",
        body: JSON.stringify({ slug, email, password }),
      }, loader);
      window.location.href = tenantUrl(result.tenant.slug, `/auth/complete?token=${encodeURIComponent(result.handoffToken)}`);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f5ef]">
      <section className="shell grid min-h-screen items-center gap-8 py-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <Link href="/" className="text-sm font-semibold text-[#176b5d]">Back to home</Link>
          <h1 className="mt-6 text-4xl font-black tracking-normal">Sign in to a vendor tenant</h1>
          <p className="mt-3 max-w-xl text-black/60">
            Vendor dashboards are private. Sign in with the owner email and password for the selected tenant.
          </p>
          {error && <p className="mt-4 rounded-md bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
          <div className="panel mt-8 p-5">
            <label className="text-sm font-semibold">Vendor tenant</label>
            <select
              className="field mt-2 w-full"
              value={selected}
              onChange={(event) => {
                const slug = event.target.value;
                setSelected(slug);
                const tenant = tenants.find((item) => item.slug === slug);
                setEmail(tenant?.ownerEmail || "");
              }}
            >
              {!tenants.length && <option value="">No vendors registered</option>}
              {tenants.map((tenant) => (
                <option key={tenant.slug} value={tenant.slug}>{tenant.vendorName} ({tenant.slug})</option>
              ))}
            </select>
            <input className="field mt-3 w-full" type="email" placeholder="Owner email" value={email} onChange={(event) => setEmail(event.target.value)} />
            <div className="relative mt-3">
              <input
                className="field w-full pr-16"
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-3 py-1.5 text-sm font-semibold text-[#176b5d] hover:bg-emerald-50"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <button disabled={!selected} onClick={() => login()} className="btn-primary mt-4 w-full disabled:opacity-50">Enter vendor dashboard</button>
            <Link href="/register" className="btn-secondary mt-3 w-full">Register new vendor</Link>
          </div>
        </div>
        <div className="grid gap-4">
          {tenants.map((tenant) => (
            <button key={tenant.slug} onClick={() => setSelected(tenant.slug)} className="panel p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md">
              <p className="text-xl font-black">{tenant.vendorName}</p>
              <p className="mt-1 font-mono text-sm text-[#176b5d]">{tenant.slug}.localhost:3000/admin/dashboard</p>
              <p className="mt-3 text-sm text-black/55">{tenant.ordersCount} orders, {tenant.activeMenuCount} active menu items</p>
              <p className="mt-2 text-sm font-semibold text-[#176b5d]">Select this vendor</p>
            </button>
          ))}
          {!tenants.length && (
            <div className="panel p-5">
              <p className="text-xl font-black">No vendors yet</p>
              <p className="mt-2 text-black/55">Register your first vendor tenant to begin.</p>
              <Link href="/register" className="btn-primary mt-4">Register vendor</Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export function RegisterPage() {
  const loader = useGlobalLoader();
  const [form, setForm] = useState({ vendorName: "", slug: "", owner: "", email: "", password: "" });
  const [error, setError] = useState("");

  function setField(name, value) {
    const next = { ...form, [name]: value };
    if (name === "vendorName" && !form.slug) {
      next.slug = value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    }
    setForm(next);
  }

  async function register(event) {
    event.preventDefault();
    const slug = form.slug || form.vendorName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    setError("");
    try {
      const result = await api("/api/tenants/register", {
        method: "POST",
        body: JSON.stringify({ ...form, slug }),
      }, loader);
      window.location.href = tenantUrl(result.tenant.slug, `/auth/complete?token=${encodeURIComponent(result.handoffToken)}`);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f5ef]">
      <section className="shell grid min-h-screen items-center py-10">
        <form onSubmit={register} className="panel mx-auto w-full max-w-xl p-6">
          <Link href="/login" className="text-sm font-semibold text-[#176b5d]">Back to login</Link>
          <h1 className="mt-5 text-3xl font-black">Register vendor tenant</h1>
          <p className="mt-2 text-sm text-black/60">Creates a separate tenant in MongoDB and redirects to its isolated URL.</p>
          {error && <p className="mt-4 rounded-md bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
          <div className="mt-6 grid gap-4">
            <input required className="field" placeholder="Vendor name" value={form.vendorName} onChange={(event) => setField("vendorName", event.target.value)} />
            <input required className="field font-mono" placeholder="tenant-slug" value={form.slug} onChange={(event) => setField("slug", event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
            <input required className="field" placeholder="Owner name" value={form.owner} onChange={(event) => setField("owner", event.target.value)} />
            <input required className="field" type="email" placeholder="Owner email" value={form.email} onChange={(event) => setField("email", event.target.value)} />
            <input required className="field" type="password" placeholder="Password" value={form.password} onChange={(event) => setField("password", event.target.value)} />
          </div>
          <button className="btn-primary mt-6 w-full">Create tenant and enter dashboard</button>
        </form>
      </section>
    </main>
  );
}

export function TenantWorkspace({ tenantSlug, view }) {
  const loader = useGlobalLoader();
  const { tenant, setTenant, loading, error } = useTenantState(tenantSlug);
  const [newItem, setNewItem] = useState({ name: "", price: "", prepMinutes: "6" });
  const [customer, setCustomer] = useState("Guest");
  const [cartItemId, setCartItemId] = useState("");
  const [lastToken, setLastToken] = useState("");

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f5ef]">
        <section className="shell py-8">
          <div className="panel p-6">
            <div className="h-4 w-36 animate-pulse rounded-full bg-black/10" />
            <div className="mt-4 h-10 w-64 max-w-full animate-pulse rounded-md bg-black/10" />
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="h-28 animate-pulse rounded-md bg-black/10" />
              <div className="h-28 animate-pulse rounded-md bg-black/10" />
              <div className="h-28 animate-pulse rounded-md bg-black/10" />
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (!tenant || error) {
    return (
      <main className="shell grid min-h-screen place-items-center py-10">
        <div className="panel max-w-lg p-6 text-center">
          <h1 className="text-2xl font-black">Tenant not found</h1>
          <p className="mt-2 text-black/60">{error || <>No vendor exists for <span className="font-mono">{tenantSlug}</span>.</>}</p>
          <Link href="/register" className="btn-primary mt-5">Create this tenant</Link>
        </div>
      </main>
    );
  }

  const metrics = getMetrics(tenant);
  const liveOrders = tenant.orders.filter((order) => order.status !== "Completed");
  const selectedCartItemId = cartItemId || tenant.menuItems.find((item) => item.active)?.id || tenant.menuItems[0]?.id || "";
  const queue = liveOrders.map((order, index) => ({
    ...order,
    wait: order.status === "Ready" ? "0m" : `${Math.max(1, index) * tenant.averagePrepMinutes}m`,
  }));

  async function callNextToken() {
    setTenant(await api(`/api/tenants/${tenant.slug}/queue/next`, { method: "PATCH" }, loader));
  }

  async function advanceOrder(id) {
    setTenant(await api(`/api/tenants/${tenant.slug}/orders/${id}`, { method: "PATCH" }, loader));
  }

  async function addMenuItem(event) {
    event.preventDefault();
    setTenant(await api(`/api/tenants/${tenant.slug}/menu`, {
      method: "POST",
      body: JSON.stringify({
        name: newItem.name,
        price: Number(newItem.price),
        prepMinutes: Number(newItem.prepMinutes),
        active: true,
      }),
    }, loader));
    setNewItem({ name: "", price: "", prepMinutes: "6" });
  }

  async function toggleMenuItem(id) {
    setTenant(await api(`/api/tenants/${tenant.slug}/menu/${id}`, { method: "PATCH" }, loader));
  }

  async function placeOrder() {
    const item = tenant.menuItems.find((menuItem) => menuItem.id === selectedCartItemId) || tenant.menuItems[0];
    if (!item) return;
    const token = nextToken(tenant);
    setTenant(await api(`/api/tenants/${tenant.slug}/orders`, {
      method: "POST",
      body: JSON.stringify({ customerName: customer || "Guest", menuItemId: item.id }),
    }, loader));
    setLastToken(token);
  }

  if (view === "shop") {
    const readyOrders = tenant.orders.filter((order) => order.status === "Ready");
    const waitingOrders = tenant.orders.filter((order) => ["Pending", "Preparing"].includes(order.status));
    const currentToken = readyOrders[0]?.token || queue[0]?.token || "--";

    return (
      <main className="min-h-screen bg-[#f7f5ef]">
        <section className="mx-auto max-w-6xl px-4 py-6">
          <Link href="/" className="text-sm font-semibold text-[#176b5d]">QueueLess platform</Link>
          <div className="panel mt-4 overflow-hidden">
            <div className="bg-[#176b5d] p-6 text-white">
              <p className="text-sm text-white/70">QR ordering page</p>
              <h1 className="mt-2 text-3xl font-black">{tenant.vendorName}</h1>
              <p className="mt-2 font-mono text-white/75">Public URL: {tenant.slug}.localhost:3000</p>
            </div>
            <div className="grid gap-5 p-5 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="space-y-5">
                {lastToken ? (
                  <div className="rounded-md bg-emerald-50 p-4 text-emerald-950">
                    <p className="text-sm font-semibold">Order placed</p>
                    <p className="mt-2 font-mono text-5xl font-black">{lastToken}</p>
                    <p className="mt-2 text-sm">You are now in {tenant.vendorName}&apos;s queue.</p>
                  </div>
                ) : (
                  <div className="rounded-md bg-amber-50 p-4 text-amber-950">
                    <p className="text-sm font-semibold">Next token preview</p>
                    <p className="mt-2 font-mono text-5xl font-black">{nextToken(tenant)}</p>
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-md border border-black/10 bg-white p-4">
                    <p className="text-sm text-black/55">Now serving</p>
                    <p className="mt-2 font-mono text-3xl font-black">{currentToken}</p>
                  </div>
                  <div className="rounded-md border border-black/10 bg-white p-4">
                    <p className="text-sm text-black/55">Waiting</p>
                    <p className="mt-2 text-3xl font-black">{waitingOrders.length}</p>
                  </div>
                  <div className="rounded-md border border-black/10 bg-white p-4">
                    <p className="text-sm text-black/55">Avg wait</p>
                    <p className="mt-2 text-3xl font-black">{Math.max(tenant.averagePrepMinutes, waitingOrders.length * tenant.averagePrepMinutes)}m</p>
                  </div>
                </div>
                <div className="grid gap-3">
                  <input className="field" placeholder="Customer name" value={customer} onChange={(event) => setCustomer(event.target.value)} />
                  <select className="field" value={selectedCartItemId} onChange={(event) => setCartItemId(event.target.value)}>
                    {tenant.menuItems.filter((item) => item.active).map((item) => (
                      <option key={item.id} value={item.id}>{item.name} - Rs. {item.price}</option>
                    ))}
                  </select>
                  <button onClick={placeOrder} className="btn-primary">Place order and get token</button>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-black">Menu</h2>
                  <div className="mt-3 grid gap-3">
                    {tenant.menuItems.filter((item) => item.active).map((item) => (
                      <button key={item.id} onClick={() => setCartItemId(item.id)} className={`rounded-md border p-4 text-left transition ${selectedCartItemId === item.id ? "border-[#176b5d] bg-emerald-50" : "border-black/10 bg-white hover:border-[#176b5d]/40"}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-bold">{item.name}</p>
                            <p className="mt-1 text-sm text-black/55">Prep time: {item.prepMinutes} min</p>
                          </div>
                          <p className="font-black">Rs. {item.price}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <h2 className="text-xl font-black">Live queue</h2>
                  <div className="mt-3 space-y-2">
                    {queue.slice(0, 6).map((order, index) => (
                      <div key={order.id} className="flex items-center justify-between rounded-md border border-black/10 bg-white p-3">
                        <div>
                          <p className="font-mono font-black">{order.token}</p>
                          <p className="text-sm text-black/55">{index + 1} in queue · {order.wait}</p>
                        </div>
                        <StatusBadge status={order.status} />
                      </div>
                    ))}
                    {!queue.length && <p className="rounded-md border border-black/10 bg-white p-3 text-sm text-black/55">No active queue right now.</p>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <AppChrome tenant={tenant}>
      <section className="shell py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#176b5d]">{tenant.vendorName}</p>
            <h1 className="mt-2 text-3xl font-black tracking-normal">{titleFor(view)}</h1>
            <p className="mt-2 max-w-2xl text-black/60">You are viewing tenant <span className="font-mono font-semibold text-black">{tenant.slug}</span>. Switch tenants to see a different isolated dataset.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={tenantUrl(tenant.slug, "/")} className="btn-secondary">Public page</a>
            <button onClick={callNextToken} className="btn-primary">Call next token</button>
          </div>
        </div>

        {view === "dashboard" && (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.map((metric) => (
                <div key={metric.label} className="panel p-5">
                  <p className="text-sm text-black/55">{metric.label}</p>
                  <p className="mt-3 break-words text-3xl font-black">{metric.value}</p>
                  <p className="mt-1 text-sm font-semibold text-[#176b5d]">{metric.change}</p>
                </div>
              ))}
            </div>
            <OrderTable orders={tenant.orders} onAdvance={advanceOrder} />
          </>
        )}

        {view === "queue" && <QueueView queue={queue} onCallNext={callNextToken} />}
        {view === "orders" && <OrdersView orders={tenant.orders} onAdvance={advanceOrder} />}
        {view === "menu" && <MenuView tenant={tenant} newItem={newItem} setNewItem={setNewItem} addMenuItem={addMenuItem} toggleMenuItem={toggleMenuItem} />}
        {view === "display" && <DisplayView tenant={tenant} queue={queue} onCallNext={callNextToken} />}
      </section>
    </AppChrome>
  );
}

function titleFor(view) {
  return {
    dashboard: "Vendor dashboard",
    queue: "Live queue",
    orders: "Order board",
    menu: "Menu management",
    display: "Pickup display",
  }[view] || "Dashboard";
}

function OrderTable({ orders, onAdvance }) {
  return (
    <div className="panel mt-6 overflow-hidden">
      <div className="border-b border-black/10 p-5">
        <h2 className="text-lg font-bold">Active orders</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-black/[0.03] text-black/55">
            <tr>
              <th className="px-5 py-3 font-semibold">Token</th>
              <th className="px-5 py-3 font-semibold">Customer</th>
              <th className="px-5 py-3 font-semibold">Items</th>
              <th className="px-5 py-3 font-semibold">Total</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="px-5 py-4 font-mono font-bold">{order.token}</td>
                <td className="px-5 py-4">{order.customer}</td>
                <td className="px-5 py-4 text-black/65">{itemSummary(order)}</td>
                <td className="px-5 py-4">Rs. {order.total}</td>
                <td className="px-5 py-4"><StatusBadge status={order.status} /></td>
                <td className="px-5 py-4"><button onClick={() => onAdvance(order.id)} className="btn-secondary min-h-9 px-3">Advance</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function QueueView({ queue, onCallNext }) {
  return (
    <div className="mt-6 grid gap-4">
      {queue.map((item, index) => (
        <div key={item.id} className="panel flex items-center justify-between p-5">
          <div className="flex items-center gap-4">
            <span className="grid h-11 w-11 place-items-center rounded-md bg-black/[0.04] font-mono text-sm font-bold">{index + 1}</span>
            <div>
              <p className="font-mono text-2xl font-black">{item.token}</p>
              <p className="text-sm text-black/55">{item.customer} · wait {item.wait}</p>
            </div>
          </div>
          <StatusBadge status={item.status} />
        </div>
      ))}
      <button onClick={onCallNext} className="btn-primary">Call next waiting token</button>
    </div>
  );
}

function OrdersView({ orders, onAdvance }) {
  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-4">
      {statusOrder.map((status) => (
        <div key={status} className="panel min-h-64 p-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">{status}</h2>
            <StatusBadge status={status} />
          </div>
          <div className="space-y-3">
            {orders.filter((order) => order.status === status).map((order) => (
              <button key={order.id} onClick={() => onAdvance(order.id)} className="w-full rounded-md border border-black/10 bg-[#fbfaf6] p-3 text-left">
                <p className="font-mono text-lg font-black">{order.token}</p>
                <p className="mt-1 text-sm text-black/65">{itemSummary(order)}</p>
                <p className="mt-2 text-sm font-semibold">Rs. {order.total}</p>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function MenuView({ tenant, newItem, setNewItem, addMenuItem, toggleMenuItem }) {
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[0.7fr_1.3fr]">
      <form onSubmit={addMenuItem} className="panel p-5">
        <h2 className="text-lg font-bold">Add item</h2>
        <div className="mt-4 grid gap-3">
          <input required className="field" placeholder="Item name" value={newItem.name} onChange={(event) => setNewItem({ ...newItem, name: event.target.value })} />
          <input required className="field" type="number" placeholder="Price" value={newItem.price} onChange={(event) => setNewItem({ ...newItem, price: event.target.value })} />
          <input required className="field" type="number" placeholder="Prep minutes" value={newItem.prepMinutes} onChange={(event) => setNewItem({ ...newItem, prepMinutes: event.target.value })} />
          <button className="btn-primary">Add to tenant menu</button>
        </div>
      </form>
      <div className="grid gap-4 md:grid-cols-2">
        {tenant.menuItems.map((item) => (
          <article key={item.id} className="panel p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">{item.name}</h2>
                <p className="mt-2 text-sm text-black/55">Estimated preparation: {item.prepMinutes} min</p>
              </div>
              <StatusBadge status={item.active ? "Ready" : "Completed"} />
            </div>
            <div className="mt-5 flex items-center justify-between">
              <p className="text-2xl font-black">Rs. {item.price}</p>
              <button onClick={() => toggleMenuItem(item.id)} className="btn-secondary">{item.active ? "Pause" : "Activate"}</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function DisplayView({ tenant, queue, onCallNext }) {
  const ready = queue.find((order) => order.status === "Ready") || queue[0];
  return (
    <div className="mt-6 rounded-lg bg-[#14231f] p-6 text-white">
      <div className="flex items-center justify-between border-b border-white/10 pb-6">
        <div>
          <p className="text-sm uppercase tracking-[0.18em] text-emerald-200">Pickup display</p>
          <h2 className="mt-2 text-3xl font-black">{tenant.vendorName}</h2>
        </div>
        <div className="text-right">
          <p className="font-mono text-sm text-white/60">{tenant.slug}.localhost:3000/admin/display</p>
          <button onClick={onCallNext} className="mt-3 rounded-md bg-emerald-300 px-4 py-2 text-sm font-black text-emerald-950 transition hover:bg-emerald-200">
            Call next token
          </button>
        </div>
      </div>
      <div className="grid items-center gap-8 py-10 lg:grid-cols-[1fr_0.8fr]">
        <div>
          <p className="text-xl text-white/60">Now serving</p>
          <p className="mt-3 font-mono text-7xl font-black leading-none sm:text-9xl">{ready?.token || "--"}</p>
        </div>
        <div className="rounded-lg bg-white/8 p-6">
          <h3 className="text-2xl font-bold">Next tokens</h3>
          <div className="mt-5 space-y-3">
            {queue.slice(0, 5).map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-md bg-white/8 px-4 py-3">
                <span className="font-mono text-2xl font-bold">{item.token}</span>
                <span className="text-white/65">{item.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
