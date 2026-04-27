import { TenantWorkspace } from "@/components/TenantWorkspace";

export default async function Page({ params }) {
  const { tenantSlug } = await params;
  return <TenantWorkspace tenantSlug={tenantSlug} view="shop" />;
}
