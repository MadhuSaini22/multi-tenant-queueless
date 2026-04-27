import mongoose from "mongoose";

const MenuItemSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    prepMinutes: { type: Number, default: 8, min: 1 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

MenuItemSchema.index({ tenantId: 1, name: 1 }, { unique: true });

export default mongoose.models.MenuItem || mongoose.model("MenuItem", MenuItemSchema);
