/** Artwork thresholds only. The wallet and the visible credit always use the real amount. */
const tiers = [
  [150000, "legendary"], [70000, "champion"], [32500, "elite"],
  [12000, "pro"], [5500, "starter"], [1000, "rookie"],
  [250, "handful"], [50, "trio"], [1, "single"],
] as const;

export function coinStackTier(amount: number) {
  return Number.isFinite(amount) ? tiers.find(([min]) => amount >= min)?.[1] : undefined;
}
