import { LoginPage } from "@/components/TenantWorkspace";

export default async function Page({ searchParams }) {
  const params = await searchParams;
  return <LoginPage initialTenant={params?.tenant || ""} />;
}
