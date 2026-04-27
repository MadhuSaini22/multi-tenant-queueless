import mongoose from "mongoose";

const TenantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true, unique: true },
    plan: { type: String, enum: ["starter", "growth"], default: "starter" },
    status: { type: String, enum: ["active", "paused"], default: "active" },
    settings: {
      averagePrepMinutes: { type: Number, default: 8 },
      tokenPrefix: { type: String, default: "A" },
    },
  },
  { timestamps: true }
);

export default mongoose.models.Tenant || mongoose.model("Tenant", TenantSchema);
