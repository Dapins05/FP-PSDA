"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types/listing";

interface RoleGuardProps {
  allowedRole: UserRole;
  redirectReason?: string;
  children: React.ReactNode;
}

export function RoleGuard({
  allowedRole,
  redirectReason,
  children,
}: RoleGuardProps) {
  const { user, isAuthReady } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthReady) return;
    if (!user) {
      router.replace(
        redirectReason ? `/login?reason=${encodeURIComponent(redirectReason)}` : "/login"
      );
      return;
    }
    if (user.role !== allowedRole) {
      router.replace(user.role === "admin" ? "/admin" : "/");
    }
  }, [user, isAuthReady, allowedRole, redirectReason, router]);

  if (!isAuthReady || !user || user.role !== allowedRole) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-xs font-semibold text-muted">
        Checking access...
      </div>
    );
  }

  return <>{children}</>;
}
