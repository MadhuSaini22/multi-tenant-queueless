import { ok, fail } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import Order from "@/models/Order";
import QueueToken from "@/models/QueueToken";

export const runtime = "nodejs";

export async function PATCH(request) {
  const auth = await requireAuth(request, ["Owner", "Staff"]);
  if (auth.error) return auth.error;

  const next = await QueueToken.findOneAndUpdate(
    { tenantId: auth.tenantId, status: { $in: ["Pending", "Preparing"] } },
    { status: "Ready", calledAt: new Date() },
    { new: true, sort: { createdAt: 1 } }
  );

  if (!next) return fail("No waiting tokens", 404);

  await Order.updateOne({ _id: next.orderId, tenantId: auth.tenantId }, { status: "Ready" });
  return ok(next);
}
