import mongoose from "mongoose";

const OrderItemSchema = new mongoose.Schema(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem" },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
    customerName: { type: String, default: "Guest" },
    phone: { type: String, default: "" },
    items: [OrderItemSchema],
    total: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["Pending", "Preparing", "Ready", "Completed"], default: "Pending" },
  },
  { timestamps: true }
);

OrderSchema.index({ tenantId: 1, status: 1, createdAt: 1 });

export default mongoose.models.Order || mongoose.model("Order", OrderSchema);
