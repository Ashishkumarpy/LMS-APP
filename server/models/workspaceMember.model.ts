import mongoose, { Document, Model, Schema } from "mongoose";

export type WorkspaceRole = "owner" | "admin" | "instructor" | "analyst" | "viewer";

export interface IWorkspaceMember extends Document {
  userId: mongoose.Types.ObjectId;
  tenantId: mongoose.Types.ObjectId;
  role: WorkspaceRole;
  status: "active" | "invited" | "suspended";
  joinedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const workspaceMemberSchema = new Schema<IWorkspaceMember>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["owner", "admin", "instructor", "analyst", "viewer"],
      default: "viewer",
    },
    status: {
      type: String,
      enum: ["active", "invited", "suspended"],
      default: "active",
      index: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

workspaceMemberSchema.index({ userId: 1, tenantId: 1 }, { unique: true });

const WorkspaceMemberModel: Model<IWorkspaceMember> =
  mongoose.model<IWorkspaceMember>("WorkspaceMember", workspaceMemberSchema);

export default WorkspaceMemberModel;
