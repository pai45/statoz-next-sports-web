export { AuthHero, type AuthHeroProps } from "./components/auth-hero";
export { AuthScreen } from "./components/auth-screen";
export { AuthBoundary, type AuthBoundaryProps } from "./components/auth-boundary";
export { AuthProvider, useRequireAuth } from "./components/auth-provider";
export { authHeroMedia } from "./constants";
export { loginHref, sanitizeReturnTo, setupHref } from "./return-path";
export {
  completeOnboarding,
  normalizeEmail,
  signInLocal,
  signOut,
  useAuthSession,
} from "./state/auth-session";
export type {
  AuthGateRequest,
  AuthHeroMedia,
  AuthSessionSnapshot,
  AuthStatus,
} from "./types";
export { isValidEmail, nameFromEmail } from "./validation";
