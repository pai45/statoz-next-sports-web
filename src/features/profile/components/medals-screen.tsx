"use client";

import Link from "next/link";

import { finest, medalGroups, metalName, nearest } from "../data/medals";
import { usePlayed } from "../state/medals";
import { useIsHydrated } from "../state/profile-identity";
import { MedalArt } from "./medal-art";
import { Ghost } from "./parts";
import { ProfileInnerPage } from "./profile-page";
import s from "./medals.module.css";

/** All twelve in their cabinet. The two that are nearest to their next metal stand in the light. */
export function MedalsScreen() {
  const ready = useIsHydrated(), { medals } = usePlayed(), won = finest(medals).length, close = nearest(medals).slice(0, 2);
  return (
    <ProfileInnerPage wide title="Medals" back="/profile" backLabel="Back to your profile" end={ready ? <b className={s.count}><span className="sr-only">You have </span>{won} of {medals.length}</b> : null}>
      <div className={s.cabinet} aria-busy={!ready || undefined}>
        {medalGroups.map((group) => ready ? (
          <section key={group}>
            <h2>{group}</h2>
            <ul>
              {medals.filter((one) => one.group === group).map((one) => {
                const near = close.includes(one);
                return (
                  <li key={one.id}><Link href={`/profile/medals/${one.id}`} data-near={near || undefined} aria-label={`${one.name}, ${one.tier ? metalName(one.tier) : "not won yet"}`}>
                    <MedalArt medal={one} size={88} /><strong>{one.name}</strong><small>{one.next === null ? "Platinum" : near ? `${one.left.toLocaleString("en-GB")} more` : `${one.have.toLocaleString("en-GB")} of ${one.next.toLocaleString("en-GB")}`}</small>
                  </Link></li>
                );
              })}
            </ul>
          </section>
        ) : <Ghost key={group} height={196} />)}
      </div>
    </ProfileInnerPage>
  );
}
