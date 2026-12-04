import mongoose, { Document, Model, Schema } from "mongoose";

export interface IOrder extends Document {
  tenantId?: mongoose.Types.ObjectId | null;
  courseId: string;
  userId?: string;
  paymentIntentId?: string;
  amount?: number;
  currency?: string;
  payment_info: Record<string, any>;
}

const orderSchema = new Schema<IOrder>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: "Tenant",
      default: null,
      index: true,
    },
    courseId: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    paymentIntentId: {
      type: String,
      sparse: true,
      unique: true,
    },
    amount: {
      type: Number,
    },
    currency: {
      type: String,
      default: "GBP",
    },
    payment_info: {
      type: Object,
    },
  },
  { timestamps: true }
);

const OrderModel: Model<IOrder> = mongoose.model<IOrder>("Order", orderSchema);

export default OrderModel;
