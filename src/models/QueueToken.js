import mongoose from "mongoose";

const QueueTokenSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    tokenNumber: { type: Number, required: true },
    tokenLabel: { type: String, required: true },
    status: { type: String, enum: ["Pending", "Preparing", "Ready", "Completed"], default: "Pending" },
    estimatedWaitMinutes: { type: Number, default: 0 },
    calledAt: Date,
    completedAt: Date,
  },
  { timestamps: true }
);

QueueTokenSchema.index({ tenantId: 1, tokenNumber: 1 }, { unique: true });
QueueTokenSchema.index({ tenantId: 1, status: 1, createdAt: 1 });

export default mongoose.models.QueueToken || mongoose.model("QueueToken", QueueTokenSchema);
