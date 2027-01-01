/** Only app-internal paths may be resumed after logging in, and never the way in itself. */
export function sanitizeReturnTo(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";

  try {
    const url = new URL(value, "https://statoz.local");
    if (url.origin !== "https://statoz.local") return "/";
    if (/^\/(login|onboarding)(\/|$)/.test(url.pathname)) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

/** Whether an address is the login page's. */
export const isLogin = (pathname: string | null) => /^\/login\/?$/.test(pathname ?? "");

export function loginHref(returnTo: string | null | undefined): string {
  return `/login?returnTo=${encodeURIComponent(sanitizeReturnTo(returnTo))}`;
}

/** A new player sets up first, and then goes on with what they were doing. */
export function setupHref(returnTo: string | null | undefined): string {
  return `/onboarding?returnTo=${encodeURIComponent(sanitizeReturnTo(returnTo))}`;
}
