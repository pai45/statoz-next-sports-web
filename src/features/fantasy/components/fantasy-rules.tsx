"use client";

import { AdaptiveDrawer } from "@statoz/design-system/web";
import { fantasyBudget, fantasyPrizes, maxFromOneTeam, scoringRules, teamSize, type FantasyPosition } from "@/domain/fantasy";

import { signed } from "../labels";
import styles from "./fantasy.module.css";

const positions: FantasyPosition[] = ["GK", "DEF", "MID", "FWD"];

export function FantasyRules({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <AdaptiveDrawer open={open} onClose={onClose} title="HOW IT WORKS">
    {open ? <div className={styles.rules}>
      <ul>
        <li>Pick {teamSize} players for {fantasyBudget} credits, at most {maxFromOneTeam} from one team.</li>
        <li>Your captain scores 2×. Your vice-captain scores 1.5×, rounded up.</li>
        <li>Players who don&apos;t come on score 0.</li>
        <li>Change your team for free until kick-off.</li>
        <li>Prizes: {fantasyPrizes.map((prize, at) => `${["1st", "2nd", "3rd"][at]} ${prize} Oz`).join(", ")}. Everyone earns XP equal to their points.</li>
        <li>Level on points? The team that cost fewer credits ranks higher.</li>
      </ul>
      <table>
        <caption>Points</caption>
        <thead><tr><th scope="col">Action</th>{positions.map((position) => <th scope="col" key={position}>{position}</th>)}</tr></thead>
        <tbody>
          {scoringRules.map(({ label, worth }) => <tr key={label}>
            <th scope="row">{label}</th>
            {positions.map((position) => {
              const points = typeof worth === "number" ? worth : worth[position];
              return <td key={position} data-minus={points < 0 || undefined}>{points ? signed(points) : "–"}</td>;
            })}
          </tr>)}
        </tbody>
      </table>
      <p>Defensive actions are tackles won, interceptions, clearances and blocks.</p>
    </div> : null}
  </AdaptiveDrawer>;
}
