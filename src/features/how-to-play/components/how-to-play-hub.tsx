"use client";

import Link from "next/link";

import { Glyph } from "@statoz/design-system/web";
import { Tile } from "@/features/profile/components/parts";
import { Head, Page, Title } from "@/shared/ui";

import { guidesIn } from "../data/guides";
import { guideGroups } from "../types";
import s from "./how-to-play.module.css";

/** Every guide as a plate: what you can play, each quiz, and what is yours. */
export function HowToPlayHub() {
  return (
    <Page>
      <Head title="How to play" back="/" backLabel="Go back" came />
      {guideGroups.map((group) => (
        <section key={group}>
          <Title>{group}</Title>
          <ul className={s.plates} data-of={guidesIn(group).length}>
            {guidesIn(group).map(({ id, title, icon }) => <li key={id}><Link href={`/how-to-play/${id}`} className={s.plate}><Tile><Glyph name={icon} size={24} aria-hidden /></Tile><strong>{title}</strong></Link></li>)}
          </ul>
        </section>
      ))}
    </Page>
  );
}
