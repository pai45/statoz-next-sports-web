import type { ReactNode } from "react";

import { Glyph, type GlyphName } from "@statoz/design-system/web";
import { fantasyPrizes } from "@/domain/fantasy/rules";
import { inviteCoins } from "@/features/friends/state/referral-store";
import { ClubCrest } from "@/features/onboarding/components/club-crest";
import { MedalArt } from "@/features/profile/components/medal-art";
import { Coins, Lamps, Tile, Xp } from "@/features/profile/components/parts";
import { levelFrames } from "@/features/profile/data/levels";
import { medalById, medalStanding, type MedalId } from "@/features/profile/data/medals";
import { Lights } from "@/features/profile/history/ticket";
import { StreakIcon } from "@/features/shell/components/nav-icons";
import { Bust } from "@/features/shop/components/spotlight";
import { streakMilestones } from "@/features/streaks/data/milestones";
import { clubByKey } from "@/mocks/onboarding/followable-leagues";
import { formatInt } from "@/shared/utils";

import type { GuideId } from "../types";
import s from "./how-to-play.module.css";

/* One small picture for each step of each guide, made of what the player will see there. */

export const Crest = ({ of, size = 40 }: { of: string; size?: number }) => { const club = clubByKey(of); return club ? <ClubCrest club={club} size={size} /> : null; };
const Big = ({ children, tone }: { children: ReactNode; tone?: "gold" | "xp" | "hit" }) => <b className={s.big} data-tone={tone}>{children}</b>;
const Icons = ({ of }: { of: readonly GlyphName[] }) => of.map((name) => <Tile key={name}><Glyph name={name} size={24} /></Tile>);
const Player = ({ id, frame = null, width = 58 }: { id: string; frame?: string | null; width?: number }) => <span className={s.player} style={{ width }}><Bust avatarId={id} frameId={frame} /></span>;
/** A square of a board: right, close, wrong or still hidden. */
const Square = ({ tone, children }: { tone?: "hit" | "near" | "miss" | "on"; children?: ReactNode }) => <span className={s.square} data-tone={tone}>{children}</span>;
const Stars = ({ of }: { of: number }) => <span className={s.stars}>{[1, 2, 3].map((n) => <Glyph key={n} name="star" size={30} data-on={n <= of || undefined} />)}</span>;
const Medal = ({ id, have }: { id: MedalId; have: number }) => { const medal = medalById(id); return medal ? <MedalArt medal={medalStanding(medal, have)} size={56} /> : null; };
/** Answers in lights, as they stand on a ticket. */
const Answers = ({ of, missed = 0 }: { of: number; missed?: number }) => <span className={s.answers}><Lights marks={Array.from({ length: of }, (_, i) => (i < missed ? "wrong" : i === missed || !missed ? "right" : "todo"))} label="" /></span>;
/** Nine squares, and a player on some of them. */
const Nine = ({ on, at }: { on: string; at?: number }) => <span className={s.nine}>{[...on].map((mark, i) => <i key={i} data-on={mark === "1" || undefined} data-at={i === at || undefined} />)}</span>;
const Days = ({ of }: { of: number }) => <span className={s.days}><Lamps lit={of} of={7} tone="fire" /></span>;
const pays = (days: number) => { const reward = streakMilestones.find((stop) => stop.days === days)?.reward; return reward?.kind === "coins" ? <Coins>{formatInt(reward.coins)}</Coins> : null; };

const rice = "eng-declan-rice", saka = "eng-bukayo-saka", bellingham = "eng-jude-bellingham";

export const guidePictures: Record<GuideId, readonly ReactNode[]> = {
  predict: [<><Crest of="epl/liv" /><Crest of="epl/mc" /><Answers of={5} /></>, <Big key="x" tone="xp">2×</Big>, <Xp key="x">+110 XP</Xp>],
  pick: [],
  fantasy: [<><Player id={rice} /><Player id={saka} /><Player id={bellingham} /></>, <><Player id={saka} /><Big tone="gold">2×</Big></>, fantasyPrizes.map((coins) => <Coins key={coins}>{coins}</Coins>)],
  duels: [<><Player id={rice} /><Big>v</Big><Player id={bellingham} /></>, <Icons key="i" of={["quiz", "person_search", "sports_soccer"]} />, <><Big tone="hit">4</Big><small>against</small><Big>3</Big></>],
  "daily-quiz": [<Answers key="l" of={5} />, <><Glyph name="timer" size={30} /><Big>15</Big></>, <><Glyph name="bolt" size={30} /><Xp>+1 XP</Xp></>],
  "quiz-paths": [<span key="p" className={s.paths}>{["Easy", "Medium", "Hard", "World"].map((name, i) => <i key={name} data-n={i}>{name}</i>)}</span>, <Answers key="l" of={10} />, <><Stars of={2} /><Coins>10</Coins></>],
  "guess-player": [<><Crest of="epl/ars" /><Glyph name="chevron_right" size={22} /><Square>?</Square><Glyph name="chevron_right" size={22} /><Square>?</Square></>, <><Crest of="epl/ars" /><Glyph name="chevron_right" size={22} /><Crest of="laliga/fcb" /><Glyph name="chevron_right" size={22} /><Square>?</Square></>, <Answers key="l" of={6} missed={3} />],
  "who-are-ya": [<Glyph key="g" name="search" size={34} />, <><Square tone="hit"><Glyph name="check" size={22} /></Square><Square tone="near">23</Square><Square tone="miss"><Glyph name="close" size={22} /></Square></>, <><span className={s.blur}><Player id={bellingham} /></span><span className={s.blur} data-less><Player id={bellingham} /></span><Player id={bellingham} /></>],
  "higher-lower": [<><Player id={saka} /><Big>88</Big></>, <><Glyph name="trending_up" size={32} /><Big>or</Big><span className={s.down}><Glyph name="trending_up" size={32} /></span></>, <><Answers of={10} /><Xp>+3 XP</Xp></>],
  "football-grid": [<Nine key="n" on="100010000" at={5} />, <><Crest of="epl/ars" /><Player id={rice} /><Square>?</Square></>, <Nine key="n" on="111111101" />],
  connections: [<>{[0, 1, 2, 3].map((n) => <Square key={n} tone="on" />)}</>, <><Glyph name="visibility" size={30} /><Glyph name="chevron_right" size={22} /><Crest of="epl/ars" /></>, <span key="b" className={s.bars}>{[0, 1, 2, 3].map((n) => <i key={n} data-n={n} />)}</span>],
  "football-bingo": [<Player key="p" id={bellingham} />, <><Crest of="bundesliga/bvb" /><Big>+</Big><Crest of="laliga/rma" /></>, <><Nine on="111111111" /><span className={s.lives}>{[1, 2, 3, 4, 5].map((n) => <Glyph key={n} name="favorite" size={22} />)}</span></>],
  coins: [<Coins key="c">+236</Coins>, <><Coins>250</Coins><Coins>{inviteCoins}</Coins></>, <Player key="p" id={rice} frame="frame_ars" width={66} />],
  streaks: [<Days key="d" of={3} />, <><span className={s.flame}><StreakIcon /></span><Big>7</Big>{pays(7)}</>, <><span className={s.flame}><StreakIcon /></span><Big>25</Big>{pays(25)}</>],
  levels: [<Medal key="m" id="eye" have={14} />, <><Medal id="eye" have={120} /><Medal id="sweep" have={18} /></>, levelFrames.slice(0, 3).map(({ frameId }) => <Player key={frameId} id={rice} frame={frameId} width={58} />)],
};
