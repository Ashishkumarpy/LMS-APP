import mongoose, { Document, Model, Schema } from "mongoose";

export interface ITenant extends Document {
  name: string;
  slug: string;
  domain?: string;
  status: "active" | "suspended" | "trial";
  plan: "starter" | "pro" | "enterprise";
  ownerId?: mongoose.Types.ObjectId;
  settings: {
    allowSelfSignup: boolean;
    allowedProviders: Array<"credentials" | "google" | "github">;
    maxUsers: number;
    maxCourses: number;
    primaryColor?: string;
    logoUrl?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const tenantSchema = new Schema<ITenant>(
  {
    name: {
      type: String,
      required: [true, "Tenant name is required"],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, "Tenant slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    domain: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ["active", "suspended", "trial"],
      default: "active",
      index: true,
    },
    plan: {
      type: String,
      enum: ["starter", "pro", "enterprise"],
      default: "pro",
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    settings: {
      allowSelfSignup: { type: Boolean, default: true },
      allowedProviders: {
        type: [String],
        enum: ["credentials", "google", "github"],
        default: ["credentials", "google", "github"],
      },
      maxUsers: { type: Number, default: 5000 },
      maxCourses: { type: Number, default: 250 },
      primaryColor: { type: String, default: "#4F46E5" },
      logoUrl: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

const TenantModel: Model<ITenant> = mongoose.model<ITenant>(
  "Tenant",
  tenantSchema
);

export default TenantModel;
