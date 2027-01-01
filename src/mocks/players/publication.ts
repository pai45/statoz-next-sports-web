/** Keep the existing ranked order while selecting half of each sport. */
export function selectPublishedPlayers<T extends {sport: string}>(ranked: readonly T[]): T[] {
  const totals = new Map<string, number>();
  for (const player of ranked) totals.set(player.sport, (totals.get(player.sport) ?? 0) + 1);
  const seen = new Map<string, number>();
  return ranked.filter(player => {
    const index = seen.get(player.sport) ?? 0;
    seen.set(player.sport, index + 1);
    return index < Math.ceil(totals.get(player.sport)! / 2);
  });
}
