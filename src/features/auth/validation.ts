/**
 * Deliberately lenient: something before an `@`, a dotted domain after it, and
 * no whitespace. The provider is the real authority on whether an address
 * exists, so this only catches obvious typos before a round trip.
 */
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string): boolean {
  return emailPattern.test(value.trim());
}

const slips: Record<string, string> = {
  "gmial.com": "gmail.com", "gmal.com": "gmail.com", "gamil.com": "gmail.com", "gmai.com": "gmail.com", "gnail.com": "gmail.com", "gmail.con": "gmail.com", "gmail.co": "gmail.com", "gmail.cm": "gmail.com",
  "yaho.com": "yahoo.com", "yahoo.con": "yahoo.com", "hotmial.com": "hotmail.com", "hotmal.com": "hotmail.com", "hotmail.con": "hotmail.com", "outlok.com": "outlook.com", "outlook.con": "outlook.com", "iclod.com": "icloud.com", "icloud.con": "icloud.com",
};

/** The address somebody most likely meant, when they slipped on a well-known one. */
export function meantEmail(value: string): string | null {
  const [name, domain, ...rest] = value.trim().split("@");
  const meant = rest.length ? undefined : slips[domain?.toLowerCase()];
  return name && meant ? `${name}@${meant}` : null;
}

/** A first guess at a player's name: "maya.k92@gmail.com" is Maya. */
export function nameFromEmail(email: string | null): string {
  if (!email || email.endsWith(".local")) return "";
  const word = email.split("@")[0].split(/[^\p{L}]+/u).find((part) => part.length > 1)?.slice(0, 16) ?? "";
  return word.charAt(0).toUpperCase() + word.slice(1);
}
