import { NextResponse } from "next/server";

function getTenantFromHost(hostname) {
  if (!hostname || hostname === "localhost" || hostname === "127.0.0.1") return "";

  if (hostname.endsWith(".localhost")) {
    return hostname.replace(".localhost", "");
  }

  const parts = hostname.split(".");
  if (parts.length > 2) {
    const subdomain = parts[0];
    return ["www", "app", "admin", "api"].includes(subdomain) ? "" : subdomain;
  }

  return "";
}

export function proxy(request) {
  const requestHeaders = new Headers(request.headers);
  const host = request.headers.get("host") || "";
  const hostname = host.split(":")[0];
  const subdomain = getTenantFromHost(hostname);
  const pathname = request.nextUrl.pathname;
  const shopMatch = request.nextUrl.pathname.match(/^\/shop\/([^/]+)/);

  if (subdomain && !["www", "app"].includes(subdomain)) {
    requestHeaders.set("x-tenant-slug", subdomain);
  }

  if (shopMatch?.[1]) {
    requestHeaders.set("x-tenant-slug", shopMatch[1]);
  }

  if (subdomain && !pathname.startsWith("/api") && !pathname.startsWith("/_next")) {
    const url = request.nextUrl.clone();

    if (pathname === "/") {
      url.pathname = `/shop/${subdomain}`;
      return NextResponse.rewrite(url, {
        request: { headers: requestHeaders },
      });
    }

    if (pathname === "/admin") {
      url.pathname = `/${subdomain}/vendor/dashboard`;
      return NextResponse.rewrite(url, {
        request: { headers: requestHeaders },
      });
    }

    if (pathname.startsWith("/admin/")) {
      const view = pathname.replace("/admin/", "");
      url.pathname = `/${subdomain}/vendor/${view}`;
      return NextResponse.rewrite(url, {
        request: { headers: requestHeaders },
      });
    }
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
