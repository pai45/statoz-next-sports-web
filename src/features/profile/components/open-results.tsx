"use client";

import { useState } from "react";

import { outcomeFor } from "@/domain/predictions";
import { Mark } from "@/features/matches/match-page/picks";
import { scoreOf } from "@/features/picks/market-detail-presentation";
import { settlePosition } from "@/features/picks/state/picks-store";
import { Key, Modal } from "@/shared/ui";
import { formatInt } from "@/shared/utils";

import { placedPicks, type PlacedPick } from "../history/record";
import { Coins } from "./parts";
import s from "./wallet.module.css";

/** Picks that are over, opened one at a time: what you said, then how it ended. */
export function OpenResults({ picks, onClose }: { /** As they were when this was opened. */ picks: PlacedPick[]; onClose: () => void }) {
  const [at, setAt] = useState(0), [paid, setPaid] = useState<number | null>(null);
  const { position, market, name, about } = picks[at], outcome = outcomeFor(market, position.outcomeId), last = at === picks.length - 1;
  const score = paid === null ? null : scoreOf(market);
  // Said again once it is over: "v Arsenal" becomes "beat Arsenal 2–1".
  const [after] = paid === null ? [] : placedPicks([{ ...position, status: market.status === "voided" ? "voided" : paid > 0 ? "won" : "lost" }]);

  function open() {
    const settled = settlePosition(position.id);
    setPaid(settled?.payoutOz ?? 0);
  }
  function next() {
    if (last) { onClose(); return; }
    setAt(at + 1); setPaid(null);
  }
  return (
    <Modal title={picks.length > 1 ? `${at + 1} of ${picks.length}` : "Your result"} size="dialog" onClose={onClose} footer={<Key key={`${at}-${paid === null}`} onPress={paid === null ? open : next}>{paid === null ? "Open" : last ? "Done" : "Next"}</Key>}>
      <div className={s.open} key={position.id}>
        <span className={s.face} data-open={paid !== null || undefined}>{outcome ? <Mark market={market} outcome={outcome} /> : null}</span>
        <p><strong>{name}</strong><span>{after?.about ?? about}</span></p>
        <div role="status" className={s.result}>
          {paid === null ? <><small>You put in</small><p className={s.big}><Coins plain>{formatInt(position.stakeOz)}</Coins></p></>
            : paid > 0 ? <><small>{market.status === "voided" ? "Coins back" : "You won"}</small><p className={s.big} data-pop><Coins>+{formatInt(paid)}</Coins></p></>
              : <><small>{score ? score.join("–") : "It didn’t happen"}</small><p className={s.big} data-pop>Not this time</p></>}
        </div>
      </div>
    </Modal>
  );
}
