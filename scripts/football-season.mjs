/** A share as a whole percentage. */
export const percent = (part, whole) => whole ? String(Math.round(100 * part / whole)) : undefined;

/** The season figures behind the position comparisons. ESPN's own save and pass percentages are unreliable, so they are worked out here. */
export function footballSeason(p, s) {
  const n = key => s[key] ?? 0;
  // Some leagues report minutes but no touches: those numbers would read as zeros.
  const tracked = n("touches") > 0;
  const keeper = /goalkeeper/i.test(p.role ?? "");
  // The roster table and this feed can differ by a save. The profile keeps the first it was given.
  const saves = +(p.stats.Saves ?? n("saves")), conceded = +(p.stats.Conceded ?? n("goalsConceded"));
  const out = { Minutes: n("minutes"), Starts: n("starts"), "Clean sheets": n("cleanSheet"), Conceded: keeper ? conceded : undefined };
  if (keeper) Object.assign(out, { Saves: saves, "Save %": percent(saves, saves + conceded), "Big chance saves": n("bigChanceSaves"), "Crosses claimed": n("crossesCaught"), Punches: n("punches") });
  else Object.assign(out, { "Shots on target %": percent(n("shotsOnTarget"), n("totalShots")), "Headed goals": n("headedGoals"), "Penalty goals": n("penaltyKickGoals") });
  if (tracked) Object.assign(out, {
    "Chances created": n("shotAssists"), "Big chances created": n("bigChanceCreated"), "Big chances missed": keeper ? undefined : n("bigChanceMissed"), "Touches in box": keeper ? undefined : n("touchesInOppBox"),
    Touches: n("touches"), "Passes completed": n("accuratePasses"), "Pass %": percent(n("accuratePasses"), n("totalPasses")), "Long balls": n("accurateLongBalls"), "Long balls %": percent(n("accurateLongBalls"), n("totalLongBalls")), Crosses: keeper ? undefined : n("accurateCrosses"),
    "Progressive carries": n("progressiveCarries"), "Duels won": n("duelsWon"), "Duels won %": percent(n("duelsWon"), n("duelsWon") + n("duelsLost")), "Fouls won": n("foulsSuffered"),
    Tackles: n("totalTackles"), Interceptions: n("interceptions"), Clearances: n("totalClearance"), Recoveries: n("recoveries"),
  });
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)]));
}
