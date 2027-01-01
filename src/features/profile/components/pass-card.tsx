import type { CSSProperties, ReactNode } from "react";

import { ClubCrest } from "@/features/onboarding/components/club-crest";
import { Bust } from "@/features/shop/components/spotlight";
import { bannerById } from "@/features/shop/lib/banners";
import { bannerArt } from "@/features/shop/lib/shop-art";
import { clubByKey } from "@/mocks/onboarding/followable-leagues";
import { publicAsset } from "@/shared/config";

import type { MedalStanding } from "../data/medals";
import { MedalArt } from "./medal-art";
import { LevelHex, nameSize } from "./stage";
import s from "./pass.module.css";

export type PassLook = { name: string; avatarId: string | null; frameId: string | null; bannerId: string | null; level: number; title?: string; club?: string };

// eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown
const Cloth = ({ id }: { id: string | null }) => <img src={publicAsset(bannerArt(bannerById(id), "stage"))} alt="" />;
const Crest = ({ club, size }: { club?: string; size: number }) => { const known = club ? clubByKey(club) : undefined; return known ? <ClubCrest club={known} size={size} /> : null; };

/** The front: you, your title, three medals and three numbers. */
export const PassFront = ({ look, medals, numbers }: { look: PassLook; medals: readonly MedalStanding[]; numbers: readonly { value: ReactNode; label: string }[] }) => (
  <span className={s.front}>
    <span className={s.cloth}><Cloth id={look.bannerId} /></span>
    <span className={s.who}><span><Bust avatarId={look.avatarId} frameId={look.frameId} /><LevelHex level={look.level} size={28} /></span></span>
    <span className={s.name} style={{ fontSize: nameSize(look.name, 250, 31, 15) } as CSSProperties}><b>{look.name}</b>{look.title || look.club ? <span><Crest club={look.club} size={22} />{look.title}</span> : null}</span>
    <span className={s.medals}>{medals.map((medal) => <MedalArt key={medal.id} medal={medal} size={50} />)}</span>
    <span className={s.numbers}>{numbers.map(({ value, label }) => <span key={label}><b>{value}</b>{label}</span>)}</span>
  </span>
);

/** The same one, lying on the plinth of the Account. */
export const SmallPass = ({ look }: { look: PassLook }) => (
  <span className={s.small}>
    <span>
      <span className={s.smallcloth}><Cloth id={look.bannerId} /></span>
      <span className={s.smallbust}><Bust avatarId={look.avatarId} frameId={look.frameId} /></span>
      <span className={s.smallwords}><b style={{ fontSize: nameSize(look.name, 112, 21, 11) }}>{look.name}</b>{look.title ? <span>{look.title}</span> : null}<span><Crest club={look.club} size={28} /><LevelHex level={look.level} size={25} /></span></span>
    </span>
  </span>
);
