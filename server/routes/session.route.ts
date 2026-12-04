import express from "express";
import {
  getConnectedAccounts,
  getMyHistory,
  getMySessions,
  linkConnectedAccount,
  revokeMySession,
  revokeOtherSessions,
  unlinkConnectedAccount,
} from "../controllers/session.controller";
import { isAuthenticated } from "../middleware/auth";

const sessionRouter = express.Router();

sessionRouter.get("/auth/sessions", isAuthenticated, getMySessions);
sessionRouter.delete("/auth/sessions/:sessionId", isAuthenticated, revokeMySession);
sessionRouter.delete("/auth/sessions", isAuthenticated, revokeOtherSessions);

sessionRouter.get("/auth/connected-accounts", isAuthenticated, getConnectedAccounts);
sessionRouter.post("/auth/connected-accounts/link", isAuthenticated, linkConnectedAccount);
sessionRouter.delete(
  "/auth/connected-accounts/:provider",
  isAuthenticated,
  unlinkConnectedAccount
);

sessionRouter.get("/auth/history", isAuthenticated, getMyHistory);

export default sessionRouter;
