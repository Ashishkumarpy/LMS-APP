"use client";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";

interface ProtectedProps {
  children: React.ReactNode;
}

const ALLOWED_CONSOLE_ROLES = new Set([
  "admin",
  "tenant_admin",
  "super_admin",
  "instructor",
]);

export default function AdminProtected({ children }: ProtectedProps) {
  const { user } = useSelector((state: any) => state.auth);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (user) {
      if (ALLOWED_CONSOLE_ROLES.has(user?.role)) {
        setIsAuthorized(true);
      } else {
        router.push("/");
      }
    } else {
      router.push("/");
    }
  }, [user, router]);

  if (isAuthorized === null) {
    return null;
  }

  return isAuthorized ? <>{children}</> : null;
}
