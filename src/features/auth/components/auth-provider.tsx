"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { isLogin } from "../return-path";
import { useAuthSession } from "../state/auth-session";
import { forgetCard } from "../state/signed-card";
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

  // The card somebody signed belongs to the login page and goes when they leave it.
  useEffect(() => { if (!isLogin(pathname)) forgetCard(); }, [pathname]);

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
      {request ? <LoginSheet request={request} onClose={close} /> : null}
    </AuthGateContext.Provider>
  );
}

export function useRequireAuth() {
  const context = useContext(AuthGateContext);
  if (!context) throw new Error("useRequireAuth must be used inside AuthProvider");
  return context.requireAuth;
}

