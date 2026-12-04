require("dotenv").config();
import mongoose, { Document, Model, Schema } from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const emailRegexPattern: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type UserRole =
  | "user"
  | "instructor"
  | "admin"
  | "tenant_admin"
  | "super_admin";

export interface IConnectedAccount {
  provider: "google" | "github" | "credentials";
  providerAccountId: string;
  email?: string;
  displayName?: string;
  avatarUrl?: string;
  linkedAt: Date;
  lastUsedAt?: Date;
}

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  avatar: {
    public_id: string;
    url: string;
  };
  role: UserRole;
  tenantId?: mongoose.Types.ObjectId | null;
  status: "active" | "suspended";
  isVerified: boolean;
  courses: Array<{ courseId: string }>;
  connectedAccounts: IConnectedAccount[];
  lastLoginAt?: Date;
  lastLoginIp?: string;
  resetPasswordToken?: string;
  resetPasswordExpire?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  comparePassword: (password: string) => Promise<boolean>;
  SignAccessToken: (sessionId?: string) => string;
  SignRefreshToken: (sessionId?: string) => string;
}

const connectedAccountSchema = new Schema<IConnectedAccount>(
  {
    provider: {
      type: String,
      enum: ["google", "github", "credentials"],
      required: true,
    },
    providerAccountId: {
      type: String,
      required: true,
    },
    email: String,
    displayName: String,
    avatarUrl: String,
    linkedAt: {
      type: Date,
      default: Date.now,
    },
    lastUsedAt: Date,
  },
  { _id: false }
);

const userSchema: Schema<IUser> = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please enter your name"],
    },
    email: {
      type: String,
      required: [true, "Please enter your email"],
      validate: {
        validator: function (value: string) {
          return emailRegexPattern.test(value);
        },
        message: "please enter a valid email",
      },
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    avatar: {
      public_id: String,
      url: String,
    },
    role: {
      type: String,
      enum: ["user", "instructor", "admin", "tenant_admin", "super_admin"],
      default: "user",
      index: true,
    },
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: "Tenant",
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
      index: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    courses: [
      {
        courseId: String,
      },
    ],
    connectedAccounts: {
      type: [connectedAccountSchema],
      default: [],
    },
    lastLoginAt: Date,
    lastLoginIp: String,
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpire: {
      type: Date,
      select: false,
    },
  },
  { timestamps: true }
);

// Hash Password before saving
userSchema.pre<IUser>("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 10);
});

// sign access token
userSchema.methods.SignAccessToken = function (sessionId?: string) {
  return jwt.sign(
    {
      id: String(this._id),
      role: this.role,
      tenantId: this.tenantId ? String(this.tenantId) : null,
      sessionId: sessionId || null,
    },
    process.env.ACCESS_TOKEN || "",
    {
      expiresIn: "15m",
    }
  );
};

// sign refresh token
userSchema.methods.SignRefreshToken = function (sessionId?: string) {
  return jwt.sign(
    {
      id: String(this._id),
      role: this.role,
      tenantId: this.tenantId ? String(this.tenantId) : null,
      sessionId: sessionId || null,
    },
    process.env.REFRESH_TOKEN || "",
    {
      expiresIn: "7d",
    }
  );
};

// compare password
userSchema.methods.comparePassword = async function (
  enteredPassword: string
): Promise<boolean> {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.set("toJSON", {
  transform: (_doc, ret: any) => {
    delete ret.password;
    delete ret.resetPasswordToken;
    delete ret.resetPasswordExpire;
    return ret;
  },
});

const userModel: Model<IUser> = mongoose.model<IUser>("User", userSchema);

export default userModel;
