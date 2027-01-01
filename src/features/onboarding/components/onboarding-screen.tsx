"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

import { ChevronLeftIcon, EditIcon } from "@statoz/design-system/web";
import { AuthBoundary, completeOnboarding, nameFromEmail, sanitizeReturnTo, useAuthSession } from "@/features/auth";
import { equipCosmetic } from "@/features/economy";
import { useDailyBoard } from "@/features/games/daily/daily-status";
import { useDayKey } from "@/features/games/daily/use-countdown";
import { longestName } from "@/features/profile/data/names";
import { saveProfileSetup, useProfileIdentity } from "@/features/profile/state/profile-identity";
import { Hall, Spotlight } from "@/features/shop/components/spotlight";
import { bannerById } from "@/features/shop/lib/banners";
import { currentStreak, useStreakSnapshot } from "@/features/streaks";
import { avatarOptionById, avatarOptions } from "@/mocks/onboarding/avatars";
import { clubByKey } from "@/mocks/onboarding/followable-leagues";
import { publicAsset } from "@/shared/config";
import { Key, Lights } from "@/shared/ui";

import { createCoinSound, type CoinSound } from "../engine/coin-sound";
import { nextUp, playedQuiz } from "../next-up";
import { pulsePurse } from "../pulse-purse";
import { ClubCrest } from "./club-crest";
import { ClubPicker } from "./club-picker";
import styles from "./onboarding.module.css";
import { SetupTrail } from "./setup-trail";

const loadCoins = () => import("./first-coins");
const FirstCoins = dynamic(() => loadCoins().then((file) => file.FirstCoins), { ssr: false });

/** The banner everybody starts with. */
const firstBanner = "stadium_night";

/** Signing up, after the login: who you are, your clubs, and the first thousand coins. */
export function OnboardingScreen() {
  return <Suspense><Gate /></Suspense>;
}

function Gate() {
  const returnTo = sanitizeReturnTo(useSearchParams().get("returnTo"));
  return (
    <AuthBoundary intent="set up your player" message="Log in to set up your player." returnTo={returnTo} fullScreen>
      <Setup returnTo={returnTo} />
    </AuthBoundary>
  );
}

function Setup({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const { email, needsOnboarding } = useAuthSession();
  // Whoever has done this before has no business here; whoever finishes it now still has coins to come.
  const [old] = useState(!needsOnboarding);
  useEffect(() => { if (old) router.replace(returnTo); }, [old, returnTo, router]);
  return old ? null : <Steps returnTo={returnTo} suggested={nameFromEmail(email)} />;
}

function Steps({ returnTo, suggested }: { returnTo: string; suggested: string }) {
  const router = useRouter();
  const identity = useProfileIdentity();
  const [name, setName] = useState(identity.displayName || suggested);
  const [nameless, setNameless] = useState(false);
  const [face, setFace] = useState(avatarOptionById(identity.avatarId).id);
  const [clubs, setClubs] = useState<string[]>(identity.clubs);
  const [set, setSet] = useState(false);
  const sound = useRef<CoinSound | null>(null);
  const board = useDailyBoard(useDayKey());
  const streak = currentStreak(useStreakSnapshot(), "overall");
  const player = name.trim();
  // The second step is in the address, so a phone's own Back leads to the first and not out of the door.
  const onClubs = useSearchParams().get("step") === "clubs" && player !== "";
  const mine = clubs.flatMap((key) => clubByKey(key) ?? []);
  const next = nextUp(returnTo, mine[0]?.sport ?? "football", board.statusOf);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!onClubs) return;
    // The coins start the moment the last button is pressed, so all of it is here before that.
    void loadCoins().then((file) => file.loadRoom());
    const made = createCoinSound();
    sound.current = made;
    return () => {
      sound.current = null;
      made?.close();
    };
  }, [onClubs]);

  function toClubs() {
    if (!player) return setNameless(true);
    window.history.pushState(null, "", `${window.location.pathname}?${new URLSearchParams({ step: "clubs", returnTo })}`);
  }
  function finish() {
    sound.current?.wake();
    saveProfileSetup({ displayName: player, avatarId: face, bannerId: firstBanner, clubs });
    equipCosmetic("avatar", face);
    equipCosmetic("banner", firstBanner);
    completeOnboarding();
    router.prefetch(next.href);
    setSet(true);
  }

  if (set) {
    return (
      <FirstCoins
        name={player}
        face={publicAsset(avatarOptionById(face).src)}
        saved={{ streak, quiz: playedQuiz(returnTo, board.statusOf) }}
        sound={sound}
        next={next.label}
        onNext={() => { router.replace(next.href); pulsePurse(); }}
      />
    );
  }

  return (
    <div className={styles.setup} data-step={onClubs ? "clubs" : "player"}>
      <Lights />
      <Hall />
      <div className={styles.you}>
        <Spotlight look={{ avatarId: face, frameId: null, banner: bannerById(firstBanner) }} />
        {onClubs ? <p className={styles.plate}>
          {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
          <span className={styles.face}><img src={publicAsset(avatarOptionById(face).src)} alt="" /></span>
          <strong>{player}</strong>
          <span className={styles.crests} role="img" aria-label={mine.map((club) => club.name).join(", ")}>
            {mine.slice(0, mine.length > 5 ? 4 : 5).map((club) => <ClubCrest key={club.key} club={club} size={34} />)}
            {mine.length > 5 ? <b>+{mine.length - 4}</b> : null}
          </span>
        </p> : null}
      </div>

      {onClubs ? (
        <section className={styles.step}>
          <header>
            <button type="button" className={styles.back} aria-label="Back to your player" onClick={() => window.history.back()}><ChevronLeftIcon size={28} aria-hidden /></button>
            <h1>Your clubs</h1>
          </header>
          <ClubPicker value={clubs} onChange={setClubs} />
          <footer>
            <SetupTrail now={2} />
            <Key onPress={finish}>{clubs.length > 0 ? "Done" : "Skip for now"}</Key>
          </footer>
        </section>
      ) : (
        <form className={styles.step} noValidate onSubmit={(event) => { event.preventDefault(); toClubs(); }}>
          <header><h1>Your player</h1></header>
          <label className={styles.name} data-wrong={nameless || undefined}>
            <input name="nickname" aria-label="Your name" aria-invalid={nameless} placeholder="Your name" autoComplete="nickname" autoCapitalize="words" spellCheck={false} enterKeyHint="next" maxLength={longestName} value={name} onChange={(event) => { setName(event.target.value); setNameless(false); }} />
            <EditIcon size={20} aria-hidden />
          </label>
          {nameless ? <p className={styles.wrong} role="alert">Add a name first.</p> : null}
          <div className={styles.faces} role="group" aria-label="Your face">
            {avatarOptions.map((option) => (
              <button key={option.id} type="button" aria-label={option.label} aria-pressed={option.id === face} onClick={() => setFace(option.id)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
                <img src={publicAsset(option.src)} alt="" />
              </button>
            ))}
          </div>
          <footer>
            <SetupTrail now={1} />
            <Key onPress={toClubs}>Next</Key>
          </footer>
        </form>
      )}
    </div>
  );
}
