"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useAuthSession } from "../state/auth-session";
import type { AuthGateRequest } from "../types";

// Only a guest who presses something needs it, so it does not weigh on every page.
const LoginSheet = dynamic(() => import("./login-sheet").then((file) => file.LoginSheet), { ssr: false });

type AuthGateContextValue = {
  requireAuth: (request: AuthGateRequest) => boolean;
};

const AuthGateContext = createContext<AuthGateContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const session = useAuthSession();
  const [request, setRequest] = useState<AuthGateRequest | null>(null);

  const requireAuth = useCallback(
    (next: AuthGateRequest): boolean => {
      if (session.status === "authenticated") return true;
      if (session.status === "hydrating") return false;
      setRequest((current) => current ?? next);
      return false;
    },
    [session.status],
  );

  const value = useMemo(() => ({ requireAuth }), [requireAuth]);

  const close = useCallback(() => setRequest(null), []);

  return (
    <AuthGateContext.Provider value={value}>
      {children}
      {request ? <LoginSheet request={request} here={`${pathname}${window.location.search}`} onClose={close} /> : null}
    </AuthGateContext.Provider>
  );
}

export function useRequireAuth() {
  const context = useContext(AuthGateContext);
  if (!context) throw new Error("useRequireAuth must be used inside AuthProvider");
  return context.requireAuth;
}

