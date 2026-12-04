"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { signIn, useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useActivationMutation,
  useForgotPasswordMutation,
  useLoginMutation,
  useRegisterMutation,
  useSocialAuthMutation,
} from "@/redux/features/auth/authApi";
import { useSelector } from "react-redux";
import { FaGithub } from "react-icons/fa";
import { Eye, EyeOff, Loader2, Lock, Mail, User, Building } from "lucide-react";

type AuthModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: "login" | "register";
};

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onOpenChange,
  defaultTab = "login",
}) => {
  const router = useRouter();
  const { data: nextAuthSession } = useSession() as any;
  const { token: activationToken, user } = useSelector((state: any) => state.auth);

  const [tab, setTab] = useState<"login" | "register" | "verify" | "forgot">(defaultTab);
  const [showPassword, setShowPassword] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [tenantSlug, setTenantSlug] = useState("");
  const [otp, setOtp] = useState("");

  const [login, { isLoading: isLoggingIn }] = useLoginMutation();
  const [register, { isLoading: isRegistering }] = useRegisterMutation();
  const [activate, { isLoading: isActivating }] = useActivationMutation();
  const [socialAuth, { isLoading: isSocialLoading }] = useSocialAuthMutation();
  const [forgotPassword, { isLoading: isSendingReset }] = useForgotPasswordMutation();

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab, open]);

  // Exchange NextAuth Google/GitHub token with backend /social-auth
  useEffect(() => {
    if (
      nextAuthSession?.provider &&
      (nextAuthSession?.idToken || nextAuthSession?.accessToken) &&
      !user
    ) {
      socialAuth({
        provider: nextAuthSession.provider,
        idToken: nextAuthSession.idToken,
        accessToken: nextAuthSession.accessToken,
        tenantSlug: tenantSlug || undefined,
      })
        .unwrap()
        .then((res) => {
          toast.success(`Signed in with ${nextAuthSession.provider}`);
          onOpenChange(false);
          if (["admin", "tenant_admin", "super_admin", "instructor"].includes(res?.user?.role)) {
            router.push("/admin");
          }
        })
        .catch((err) => {
          toast.error(err?.data?.message || "OAuth sign-in failed");
          signOut({ redirect: false });
        });
    }
  }, [nextAuthSession, user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res: any = await login({ email, password }).unwrap();
      toast.success("Welcome back");
      onOpenChange(false);
      if (["admin", "tenant_admin", "super_admin", "instructor"].includes(res?.user?.role)) {
        router.push("/admin");
      }
    } catch (err: any) {
      toast.error(err?.data?.message || "Invalid credentials");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register({
        name,
        email,
        password,
        tenantSlug: tenantSlug || undefined,
      }).unwrap();
      toast.success("Verification code sent to your email");
      setTab("verify");
    } catch (err: any) {
      toast.error(err?.data?.message || "Registration failed");
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await activate({
        activation_token: activationToken,
        activation_code: otp,
      }).unwrap();
      toast.success("Account activated! You can now sign in.");
      setTab("login");
    } catch (err: any) {
      toast.error(err?.data?.message || "Invalid verification code");
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res: any = await forgotPassword({ email }).unwrap();
      toast.success(res?.message || "Reset link sent");
      setTab("login");
    } catch (err: any) {
      toast.error(err?.data?.message || "Could not send reset email");
    }
  };

  const handleOAuth = (provider: "google" | "github") => {
    signIn(provider, { callbackUrl: "/" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold tracking-tight">
            {tab === "login" && "Sign in to Academy"}
            {tab === "register" && "Create your account"}
            {tab === "verify" && "Verify your email"}
            {tab === "forgot" && "Reset password"}
          </DialogTitle>
          <DialogDescription>
            {tab === "login" && "Access your courses, devices, and workspace console."}
            {tab === "register" && "Join an organization or start learning today."}
            {tab === "verify" && "Enter the 6-digit code sent to your inbox."}
            {tab === "forgot" && "We will email you a secure password reset link."}
          </DialogDescription>
        </DialogHeader>

        {(tab === "login" || tab === "register") && (
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isSocialLoading}
              onClick={() => handleOAuth("google")}
              className="h-10 font-medium"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Google
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isSocialLoading}
              onClick={() => handleOAuth("github")}
              className="h-10 font-medium"
            >
              <FaGithub className="h-4 w-4" />
              GitHub
            </Button>
          </div>
        )}

        {(tab === "login" || tab === "register") && (
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
            <span className="mx-3 shrink text-[11px] uppercase tracking-wider text-slate-400">
              or continue with email
            </span>
            <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
          </div>
        )}

        <AnimatePresence mode="wait">
          {tab === "login" && (
            <motion.form
              key="login"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleLogin}
              className="space-y-3.5"
            >
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setTab("forgot")}
                    className="text-xs text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-9 pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full h-10"
                disabled={isLoggingIn}
              >
                {isLoggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign In
              </Button>

              <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                New to Academy?{" "}
                <button
                  type="button"
                  onClick={() => setTab("register")}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                >
                  Create an account
                </button>
              </p>
            </motion.form>
          )}

          {tab === "register" && (
            <motion.form
              key="register"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleRegister}
              className="space-y-3"
            >
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Organization Slug <span className="text-slate-400">(optional)</span>
                </label>
                <div className="relative">
                  <Building className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    value={tenantSlug}
                    onChange={(e) => setTenantSlug(e.target.value)}
                    placeholder="acme-engineering"
                    className="pl-9"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full h-10"
                disabled={isRegistering}
              >
                {isRegistering && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Account
              </Button>

              <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => setTab("login")}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                >
                  Sign in
                </button>
              </p>
            </motion.form>
          )}

          {tab === "verify" && (
            <motion.form
              key="verify"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              onSubmit={handleVerify}
              className="space-y-4"
            >
              <Input
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="text-center text-lg tracking-[0.4em] font-mono h-12"
              />
              <Button
                type="submit"
                variant="primary"
                className="w-full h-10"
                disabled={isActivating}
              >
                {isActivating && <Loader2 className="h-4 w-4 animate-spin" />}
                Verify & Activate
              </Button>
            </motion.form>
          )}

          {tab === "forgot" && (
            <motion.form
              key="forgot"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              onSubmit={handleForgot}
              className="space-y-4"
            >
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setTab("login")}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="flex-1"
                  disabled={isSendingReset}
                >
                  {isSendingReset && <Loader2 className="h-4 w-4 animate-spin" />}
                  Send Reset Link
                </Button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
};
