import { Request } from "express";
import { IUser } from "../models/user.model";

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
      sessionId?: string | null;
      tenantId?: string | null;
      workspaceRole?: string | null;
      correlationId?: string;
    }
  }
}
