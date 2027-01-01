"use client";

import { useState, type ReactNode } from "react";

import { BlockIcon, CheckIcon } from "@statoz/design-system/web";
import { equipCosmetic, grantFrame, readEconomy, useEconomy } from "@/features/economy";
import { Oz } from "@/features/matches/match-page/covers";
import { Bust } from "@/features/shop/components/spotlight";
import { useWorn } from "@/features/shop/hooks/use-worn";
import { equipShopItem } from "@/features/shop/lib/equip-shop-item";
import { ownsProduct, type ShopKind, type ShopProduct } from "@/features/shop/lib/shop-catalog";
import { publicAsset } from "@/shared/config";
import { Chips, Key, Quiet, SmallKey } from "@/shared/ui";
import { formatInt } from "@/shared/utils";

import { frameName, glowOf } from "../data/glow";
import { levelFrameById, levelFrames } from "../data/levels";
import { finest, titleOf } from "../data/medals";
import { goods, playersOf, productOf, teamOfClub } from "../state/goods";
import { usePlayed } from "../state/medals";
import { usePlayerProgress } from "../state/player-progress";
import { playerDisplayName } from "../state/player-standing";
import { saveTitle, useIsHydrated, useProfileIdentity } from "../state/profile-identity";
import { useBuyLook } from "../state/use-buy-look";
import { MedalArt } from "./medal-art";
import { Ghost } from "./parts";
import { ProfileInnerPage, Two } from "./profile-page";
import { Nameplate, Plinth, Stage, Thing, You } from "./stage";
import s from "./look.module.css";

type Part = ShopKind | "title";
const parts: readonly { id: Part; label: string }[] = [{ id: "avatar", label: "Player" }, { id: "frame", label: "Frame" }, { id: "banner", label: "Banner" }, { id: "title", label: "Title" }];
const shelves: Record<ShopKind, { href: string; words: string }> = { avatar: { href: "/shop?tab=players", words: "All players" }, frame: { href: "/shop?tab=frames", words: "All frames" }, banner: { href: "/shop?tab=banners", words: "All banners" } };
/** What is being tried on. A part that is not in it stays as it is; `null` is no frame. */
type Tries = { [part in ShopKind]?: string | null } & { title?: string };

const gate = { intent: "change how you look", message: "Log in to change how you look", at: "/profile/look" };

/** You, in front of the mirror: everything you have, what your club and your level could add, and one button for what you see. */
export function LookScreen() {
  const ready = useIsHydrated();
  return ready ? <Look /> : (
    <ProfileInnerPage wide title="Your look" back="/profile" backLabel="Back to your profile" gate={gate}>
      <Two stage={<Stage label="Loading"><Thing><span className={s.nobody} /></Thing><Plinth id="look-wait" /></Stage>}><div className={s.waiting} aria-busy="true"><Ghost height={42} /><Ghost height={226} /><Ghost height={56} /></div></Two>
    </ProfileInnerPage>
  );
}

function Look() {
  const worn = useWorn(), economy = useEconomy(), { clubs, displayName, title: chosen } = useProfileIdentity(), { level } = usePlayerProgress(), { medals } = usePlayed();
  const title = titleOf(medals, chosen), [part, setPart] = useState<Part>("avatar"), [tries, setTries] = useState<Tries>({});
  // Put in order when the page opens: what was just got must not jump away from under the finger.
  const [laid] = useState(() => layOut(worn, teamOfClub(clubs[0])));
  const on = { avatar: tries.avatar ?? worn.avatar, frame: tries.frame === undefined ? worn.frame : tries.frame, banner: tries.banner ?? worn.banner, title: tries.title ?? title?.id };

  const changed = (["avatar", "frame", "banner"] as const).filter((kind) => on[kind] !== worn[kind]), retitled = on.title !== title?.id;
  const locked = levelFrameById(on.frame), closed = locked && locked.level > level ? locked : undefined;
  const buys = changed.flatMap((kind) => productOf(kind, on[kind]) ?? []).filter((one) => !ownsProduct(one, economy)), price = buys.reduce((sum, one) => sum + one.price, 0);
  const { buy, moment } = useBuyLook(buys.length > 0 && price <= economy.coins);
  const reset = (kind: Part) => setTries(({ [kind]: gone, ...rest }) => { void gone; return rest; });

  function wear() {
    if (buys.length && !buy(buys)) return;
    for (const kind of changed) {
      const id = on[kind];
      if (kind === "frame" && levelFrameById(id)) { grantFrame(id!); equipCosmetic("frame", id); }
      else if (id === null) equipCosmetic("frame", null);
      else if (readEconomy().owned[`${kind}Ids`].includes(id)) equipShopItem(kind, id);
    }
    if (retitled && on.title) saveTitle(on.title);
    setTries({});
  }

  const has = (one: ShopProduct) => ownsProduct(one, economy), cost = (one: ShopProduct) => (has(one) ? "Yours" : <span className={s.price}><Oz />{one.price}</span>);
  const choose = (kind: Part, id: string | null) => (id === (kind === "title" ? title?.id : worn[kind]) ? reset(kind) : setTries((old) => ({ ...old, [kind]: id ?? null })));
  const option = (kind: ShopKind, id: string | null, name: string, picture: ReactNode, under: ReactNode) => (
    <button key={id ?? "none"} type="button" className={s.pick} aria-pressed={on[kind] === id} aria-label={name} onClick={() => choose(kind, id)}>{picture}<strong>{name}</strong><small>{under}</small>{worn[kind] === id ? <em><CheckIcon size={15} aria-label="On you" /></em> : null}</button>
  );
  // eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown
  const cloth = (one: ShopProduct) => <span className={s.cloth}><img src={publicAsset(one.art)} alt="" loading="lazy" /></span>;

  return (
    <ProfileInnerPage wide title="Your look" back="/profile" backLabel="Back to your profile" glow={glowOf(on.frame)} gate={gate}>
      <Two stage={
        <Stage label="How you look" bannerId={on.banner} className={s.mirror}>
          <Thing><You avatarId={on.avatar} frameId={on.frame} level={level} /></Thing>
          <Plinth id="look" />
          <Nameplate name={displayName || playerDisplayName} under={medals.find(({ id }) => id === on.title)?.name} />
        </Stage>
      }>
        <Chips label="What to change" items={parts} selected={part} onSelect={setPart} />
        <div className={s.options} data-part={part}>
          {part === "avatar" ? laid.avatar.map((one) => option("avatar", one.id, one.plate, <span className={s.face}><Bust avatarId={one.id} frameId={null} /></span>, cost(one)))
            : part === "frame" ? (
              <>
                {option("frame", null, "None", <span className={s.none}><BlockIcon size={34} /></span>, "Yours")}
                {laid.frame.map((one) => option("frame", one.id, one.plate, <Bust avatarId={on.avatar} frameId={one.id} />, cost(one)))}
                {levelFrames.map((one) => option("frame", one.frameId, one.name.replace(" frame", ""), <Bust avatarId={on.avatar} frameId={one.frameId} />, level >= one.level ? "Yours" : <span className={s.level}>Level {one.level}</span>))}
              </>
            ) : part === "banner" ? laid.banner.map((one) => option("banner", one.id, one.plate, cloth(one), cost(one)))
              : finest(medals).length ? finest(medals).map((medal) => <button key={medal.id} type="button" className={s.title} aria-pressed={on.title === medal.id} onClick={() => choose("title", medal.id)}><MedalArt medal={medal} size={34} ribbon={false} /><strong>{medal.name}</strong>{title?.id === medal.id ? <em><CheckIcon size={15} aria-label="On you" /></em> : null}</button>)
                : <p className={s.untitled}>Your first medal gives you a title</p>}
        </div>
        <div className={s.do} role="status">
          {closed ? <div className={s.closed}><p>{closed.name} opens at level {closed.level}</p><SmallKey href="/profile/xp">See levels</SmallKey></div>
            : price > economy.coins ? <div className={s.closed}><p><b>{formatInt(price - economy.coins)}</b> more coins</p><SmallKey href="/profile/earn">Get coins</SmallKey></div>
              : buys.length ? <Key tone="gold" onPress={wear}>Get {buys.length > 1 ? "this look" : buys[0].kind === "frame" ? frameName(buys[0].id) : buys[0].plate}<span className={s.pay}><Oz />{formatInt(price)}</span></Key>
                : changed.length || retitled ? <Key onPress={wear}>Wear it</Key>
                  : part === "title" && !finest(medals).length ? <Key href="/profile/medals">See your medals</Key> : <p className={s.worn}><CheckIcon size={20} aria-hidden />You’re wearing this</p>}
        </div>
        {part === "title" ? null : <div className={s.more}><Quiet href={shelves[part].href}>{shelves[part].words} in the Shop</Quiet></div>}
      </Two>
      {moment}
    </ProfileInnerPage>
  );
}

/** What they have first, what is on at the front, and then what their club has for them. */
function layOut(worn: ReturnType<typeof useWorn>, team: ReturnType<typeof teamOfClub>): Record<ShopKind, ShopProduct[]> {
  const economy = readEconomy(), extra: Record<ShopKind, (ShopProduct | undefined)[]> = { avatar: team ? playersOf(team).slice(0, 4) : [], frame: [productOf("frame", team?.frameId ?? null)], banner: [productOf("banner", team?.bannerId ?? null)] };
  const shelf = (kind: ShopKind) => {
    const mine = goods.filter((one) => one.kind === kind && ownsProduct(one, economy)).sort((a, b) => Number(b.id === worn[kind]) - Number(a.id === worn[kind]) || b.price - a.price);
    return [...mine, ...extra[kind].filter((one): one is ShopProduct => one !== undefined && !mine.includes(one))];
  };
  return { avatar: shelf("avatar"), frame: shelf("frame"), banner: shelf("banner") };
}
