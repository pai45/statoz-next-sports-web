"use client";

import { useState } from "react";

import { CheckIcon } from "@statoz/design-system/web";
import { clock12, clock24 } from "@/features/matches/clock-format";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { useKickoff } from "@/features/matches/match-page/hero";
import { sportFixtures } from "@/mocks/matches";
import { useClock } from "@/shared/hooks";
import { Chips, Quiet, Title } from "@/shared/ui";

import { deviceTimeZoneId, timeZoneOptions } from "../data/time-zones";
import { matchName } from "../history/record";
import { saveClock, saveTimeZone, useIsHydrated, useProfileIdentity } from "../state/profile-identity";
import type { Clock } from "../types";
import { Ghost } from "./parts";
import { ProfileInnerPage } from "./profile-page";
import s from "./account.module.css";

/** A match everybody can see the change on. */
const example = sportFixtures.find(({ status, sport }) => status === "scheduled" && sport === "football") ?? sportFixtures[0];
const clocks: readonly { id: Clock; label: string }[] = [{ id: "24", label: "22:00" }, { id: "12", label: "10:00 pm" }];
/** The places most of our players are in. The rest comes when it is asked for. */
const often = ["Asia/Kolkata", "Europe/London", "Europe/Paris", "Asia/Dubai", "Asia/Dhaka", "Asia/Singapore", "America/New_York", "Australia/Sydney"];

/** Where you are and how you read a clock. Every match on the site goes by it at once. */
export function TimesScreen() {
  const ready = useIsHydrated();
  return (
    <ProfileInnerPage title="Match times" back="/profile/account" backLabel="Back to your account">
      {ready ? <Times /> : <div className={s.waiting} aria-busy="true"><Ghost height={118} /><Ghost height={56} /><Ghost height={56} /></div>}
    </ProfileInnerPage>
  );
}

function Times() {
  const { timeZoneId, clock } = useProfileIdentity(), { time, day } = useKickoff(example), now = useClock(), [all, setAll] = useState(false);
  const chosen = timeZoneId ?? deviceTimeZoneId, shown = timeZoneOptions.filter(({ id }) => all || often.includes(id) || id === chosen);
  const at = (timeZone?: string) => (now === null ? "" : new Intl.DateTimeFormat("en-GB", { ...(clock === "12" ? clock12 : clock24), timeZone }).format(now));
  return (
    <>
      <div className={s.kick} role="img" aria-label={`${matchName(example)}, ${day} ${time}`}>
        <span><TeamBadge team={example.home} size={46} /><b>{time}</b><TeamBadge team={example.away} size={46} /></span><small>{day}</small>
      </div>
      <Chips label="Clock" items={clocks} selected={clock} onSelect={saveClock} />
      <section>
        <Title>Where you are</Title>
        <div className={s.places} role="group" aria-label="Where you are">
          {[{ id: deviceTimeZoneId, label: "This device", zone: undefined }, ...shown.map(({ id, label }) => ({ id, label, zone: id as string | undefined }))].map(({ id, label, zone }) => (
            <button key={id} type="button" aria-pressed={id === chosen} onClick={() => saveTimeZone(id)}><strong>{label}</strong><span>{at(zone)}</span><i aria-hidden>{id === chosen ? <CheckIcon size={22} /> : null}</i></button>
          ))}
        </div>
        {all ? null : <div className={s.leave}><Quiet onPress={() => setAll(true)}>Show all places</Quiet></div>}
      </section>
    </>
  );
}
