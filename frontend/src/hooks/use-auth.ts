"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import type { UserRole } from "@/lib/types";

/** Access the current auth state. */
export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const logout = useAuthStore((s) => s.logout);
  return { user, hydrated, logout, isAuthenticated: !!user };
}

/** Redirect to /login when not authenticated (after hydration). */
export function useRequireAuth() {
  const router = useRouter();
  const { user, hydrated } = useAuth();

  useEffect(() => {
    if (hydrated && !user) {
      router.replace("/login");
    }
  }, [hydrated, user, router]);

  return { user, hydrated };
}

export function hasRole(role: UserRole | undefined, allowed: UserRole[]) {
  return !!role && allowed.includes(role);
}
