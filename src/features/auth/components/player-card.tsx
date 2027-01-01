/* eslint-disable @next/next/no-img-element -- already at the size they are shown */
"use client";

import { useEffect, useRef } from "react";

import { BrandIcon } from "@statoz/design-system/web";
import { publicAsset } from "@/shared/config";

import { card, example, inkOn, type Mark } from "../signing/ink";
import styles from "./player-card.module.css";

/**
 * A guest's own card, drawn like the five on the login page. `unsigned` is the
 * one in the pop-up, which card-show.ts moves by its parts; without it the card
 * is lit and carries the signature it was given.
 */
export function PlayerCard({ unsigned, ink }: { unsigned?: boolean; ink?: readonly Mark[] }) {
  const paper = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ink && paper.current) inkOn(paper.current)?.draw(ink); }, [ink]);

  return (
    <div className={styles.card} data-part="card" aria-hidden>
      {unsigned ? <div className={styles.back}><div><BrandIcon name="logo" size={108} alt="" /></div></div> : null}
      <div className={styles.front}>
        <div className={styles.face}>
          {unsigned ? <span className={styles.label} data-part="label">New signing</span> : null}
          <BrandIcon name="logo" size={19} alt="" className={styles.logo} />
          <div className={styles.picture}>
            {unsigned ? <img src={publicAsset("/assets/onboarding/card-dark.webp")} alt="" /> : null}
            <img src={publicAsset("/assets/onboarding/card-lit.webp")} alt="" data-part="lit" style={unsigned ? { opacity: 0 } : undefined} />
          </div>
          <div className={styles.foil} data-part="foil" />
          {unsigned ? <><div className={styles.glare} data-part="glare" /><div className={styles.sweep} data-part="sweep" /></> : null}
          <p className={styles.name}>You</p>
          {unsigned ? <div className={styles.white} data-part="white" /> : null}
        </div>
        {unsigned ? (
          <>
            <div className={styles.ask} data-part="ask">
              <svg viewBox="0 0 176 24"><path d="M2 8l10 10M12 8L2 18" /><path d="M20 20H176" /></svg>
              <span>Sign here</span>
            </div>
            <svg className={styles.example} viewBox={`0 0 ${card.width} ${card.height}`}><path data-part="example" d={example} /></svg>
          </>
        ) : null}
        <canvas ref={paper} className={styles.ink} data-part="ink" data-live={unsigned} />
      </div>
      {unsigned ? <Pen /> : null}
    </div>
  );
}

/** A gold paint pen. Its tip is the left end, which is what moves. */
const Pen = () => (
  <svg className={styles.pen} data-part="pen" viewBox="0 0 138 20">
    <path d="M0 10L9 5.5H16V14.5H9Z" fill="#ffd23c" />
    <path d="M14 4L24 2.5V17.5L14 16Z" fill="#8fa3c8" />
    <path d="M14 4L24 2.5V8H14Z" fill="#dfe9ff" />
    <path d="M24 1.5H118Q126 1.5 126 10T118 18.5H24Z" fill="#142447" />
    <path d="M24 3.5H119Q123 4.5 124 7H24Z" fill="#4b6cab" />
    <path d="M34 1.5H46V18.5H34Z" fill="#fdc700" />
    <path d="M34 3.5H46V7H34Z" fill="#fff0ae" />
    <path d="M126 5H132V15H126Z" fill="#fdc700" />
  </svg>
);
