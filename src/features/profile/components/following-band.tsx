"use client";

import { useState } from "react";

import { EditIcon, StarIcon } from "@statoz/design-system/web";
import { ClubCrest } from "@/features/onboarding/components/club-crest";
import { clubByKey } from "@/mocks/onboarding/followable-leagues";

import { saveClubs } from "../state/profile-identity";
import type { ProfileIdentity } from "../types";
import { FollowingEditor } from "./following-editor";
import styles from "./clubhouse.module.css";

export function FollowingBand({ identity }: { identity: ProfileIdentity }) {
  const [editing, setEditing] = useState(false);
  const clubs = identity.clubs.flatMap((key) => clubByKey(key) ?? []);

  return (
    <>
      <button type="button" className={styles.row} onClick={() => setEditing(true)}>
        <StarIcon size={21} aria-hidden />
        <span>Your clubs{clubs.length ? null : <small>Pick the ones you follow</small>}</span>
        <EditIcon size={18} aria-hidden />
      </button>
      {clubs.length > 0 && (
        <ul className={styles.teams}>
          {clubs.map((club) => <li key={club.key}><ClubCrest club={club} size={32} /><span>{club.name}<small>{club.league}</small></span></li>)}
        </ul>
      )}
      {editing && (
        <FollowingEditor clubs={identity.clubs} sport={identity.primarySport} onCancel={() => setEditing(false)} onSave={(next) => {
          saveClubs(next);
          setEditing(false);
        }} />
      )}
    </>
  );
}
