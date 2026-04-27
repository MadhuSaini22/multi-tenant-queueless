import { fail, ok } from "@/lib/api";
import { listTenants } from "@/services/tenant-service";

export const runtime = "nodejs";

export async function GET() {
  try {
    return ok(await listTenants());
  } catch (error) {
    return fail(error.message, 500);
  }
}
