"use client";

import { CloseIcon } from "@statoz/design-system/web";
import { ClubCrest } from "@/features/onboarding/components/club-crest";
import { ClubPicker } from "@/features/onboarding/components/club-picker";
import { clubByKey, followableLeagues } from "@/mocks/onboarding/followable-leagues";
import { Row, Title } from "@/shared/ui";

import { saveClubs, useIsHydrated, useProfileIdentity } from "../state/profile-identity";
import { Ghost } from "./parts";
import { ProfileInnerPage } from "./profile-page";
import s from "./account.module.css";

const leagueOf = (key: string) => followableLeagues.find(({ id }) => key.startsWith(`${id}/`))?.name;

/** Your clubs in their order, and the way to more. The first one is the one on your nameplate. */
export function ClubsScreen() {
  const ready = useIsHydrated(), { clubs } = useProfileIdentity(), mine = clubs.flatMap((key) => clubByKey(key) ?? []);
  const without = (key: string) => clubs.filter((other) => other !== key);
  return (
    <ProfileInnerPage title="Your clubs" back="/profile/account" backLabel="Back to your account" gate={{ intent: "choose your clubs", message: "Log in to choose your clubs", at: "/profile/clubs" }}>
      {ready ? (
        <>
          {mine.length ? (
            <ul className={s.clubs}>
              {mine.map((club, i) => <Row key={club.key} mark={<ClubCrest club={club} size={40} />} title={club.fullName ?? club.name} note={i ? leagueOf(club.key) : <span data-tone="gold">On your nameplate</span>}
                end={<span className={s.clubkeys}>{i ? <button type="button" aria-label={`Put ${club.name} on your nameplate`} onClick={() => saveClubs([club.key, ...without(club.key)])}>Put first</button> : null}<button type="button" data-drop aria-label={`Remove ${club.name}`} onClick={() => saveClubs(without(club.key))}><CloseIcon size={20} aria-hidden /></button></span>} />)}
            </ul>
          ) : null}
          <section>
            <Title>{mine.length ? "Add a club" : "Choose your first"}</Title>
            <div className={s.picker}><ClubPicker value={clubs} sport={mine[0]?.sport} onChange={saveClubs} /></div>
          </section>
        </>
      ) : <div className={s.waiting} aria-busy="true"><Ghost height={62} /><Ghost height={50} /><Ghost height={240} /></div>}
    </ProfileInnerPage>
  );
}
