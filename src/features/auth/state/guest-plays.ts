type Bag = Record<string, unknown>;

const dayKey = /^\d{4}-\d{2}-\d{2}$/;
const isBag = (value: unknown): value is Bag => typeof value === "object" && value !== null && !Array.isArray(value);
const nameOf = (value: unknown) => (isBag(value) && typeof value.id === "string" ? value.id : JSON.stringify(value));

function together(own: unknown, guest: unknown): unknown {
  if (Array.isArray(own) && Array.isArray(guest)) {
    const known = new Set(own.map(nameOf));
    return [...own, ...guest.filter((one) => !known.has(nameOf(one)))];
  }
  if (!isBag(own) || !isBag(guest)) return own;
  const all: Bag = { ...guest, ...own };
  for (const key of Object.keys(own)) {
    // A day's play is one thing: two halves of it would make a game nobody played.
    if (key in guest && !(dayKey.test(key) && isBag(own[key]))) all[key] = together(own[key], guest[key]);
  }
  return all;
}

/**
 * A player's own record with what they played as a guest before they logged in,
 * which the site tells them they will keep. What is in both stays as the player
 * left it, so nothing is paid twice.
 */
export function withGuestPlays(own: string | null, guest: string | null): string | null {
  if (own === null || guest === null) return own ?? guest;
  try {
    return JSON.stringify(together(JSON.parse(own), JSON.parse(guest)));
  } catch {
    return own;
  }
}
