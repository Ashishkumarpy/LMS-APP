import express from "express";
import {
  activateUser,
  deleteUser,
  forgotPassword,
  getAllUsers,
  getUserInfo,
  loginUser,
  logoutUser,
  registrationUser,
  resetPassword,
  socialAuth,
  updateAccessToken,
  updatePassword,
  updateProfilePicture,
  updateUserInfo,
  updateUserRole,
} from "../controllers/user.controller";
import { authorizeRoles, isAuthenticated } from "../middleware/auth";
import { rateLimit } from "express-rate-limit";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

const userRouter = express.Router();

userRouter.post("/registration", authLimiter, registrationUser);
userRouter.post("/activate-user", authLimiter, activateUser);
userRouter.post("/login", authLimiter, loginUser);
userRouter.post("/social-auth", authLimiter, socialAuth);
userRouter.post("/forgot-password", authLimiter, forgotPassword);
userRouter.post("/reset-password", authLimiter, resetPassword);

userRouter.get("/refresh", updateAccessToken);
userRouter.post("/refresh", updateAccessToken);

userRouter.get("/logout", isAuthenticated, logoutUser);
userRouter.get("/me", isAuthenticated, getUserInfo);
userRouter.put("/update-user-info", isAuthenticated, updateUserInfo);
userRouter.put("/update-user-password", isAuthenticated, updatePassword);
userRouter.put("/update-user-avatar", isAuthenticated, updateProfilePicture);

userRouter.get(
  "/get-users",
  isAuthenticated,
  authorizeRoles("admin", "tenant_admin", "super_admin"),
  getAllUsers
);

userRouter.put(
  "/update-user",
  isAuthenticated,
  authorizeRoles("admin", "tenant_admin", "super_admin"),
  updateUserRole
);

userRouter.delete(
  "/delete-user/:id",
  isAuthenticated,
  authorizeRoles("admin", "tenant_admin", "super_admin"),
  deleteUser
);

export default userRouter;
