import { TenantWorkspace } from "@/components/TenantWorkspace";
import AdminGuard from "@/components/AdminGuard";

export default async function Page({ params }) {
  const { tenantSlug } = await params;
  return (
    <AdminGuard tenantSlug={tenantSlug}>
      <TenantWorkspace tenantSlug={tenantSlug} view="dashboard" />
    </AdminGuard>
  );
}
