import mongoose from "mongoose";

const CustomerSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    name: { type: String, default: "Guest" },
    phone: { type: String, trim: true },
  },
  { timestamps: true }
);

CustomerSchema.index({ tenantId: 1, phone: 1 });

export default mongoose.models.Customer || mongoose.model("Customer", CustomerSchema);
