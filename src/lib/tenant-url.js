export function tenantUrl(slug, path = "/") {
  if (typeof window === "undefined") return `/${slug}/vendor/dashboard`;

  const { protocol, hostname, port } = window.location;
  const portPart = port ? `:${port}` : "";

  if (hostname === "localhost" || hostname.endsWith(".localhost")) {
    return `${protocol}//${slug}.localhost${portPart}${path}`;
  }

  const parts = hostname.split(".");
  const baseHost = parts.length > 2 ? parts.slice(1).join(".") : hostname;
  return `${protocol}//${slug}.${baseHost}${portPart}${path}`;
}

export function platformUrl(path = "/") {
  if (typeof window === "undefined") return path;

  const { protocol, hostname, port } = window.location;
  const portPart = port ? `:${port}` : "";

  if (hostname.endsWith(".localhost")) {
    return `${protocol}//localhost${portPart}${path}`;
  }

  const parts = hostname.split(".");
  if (parts.length > 2) {
    return `${protocol}//${parts.slice(1).join(".")}${portPart}${path}`;
  }

  return path;
}

export function isTenantHost(slug) {
  if (typeof window === "undefined") return false;
  return window.location.hostname === `${slug}.localhost` || window.location.hostname.startsWith(`${slug}.`);
}
