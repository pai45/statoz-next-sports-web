import { createVoice, type Voice } from "@/features/onboarding/engine/coin-sound";

/** What buying sounds like: coins that climb a scale, an anvil, cracks, and a crowd. Made on the spot, like the first coins. */
export type BuySound = Pick<Voice, "wake" | "mute" | "close"> & {
  /** One coin of many, `k` from the first to the last of them. */
  coin: (k: number) => void;
  /** Everything rushes together, for so many seconds. */
  rush: (seconds: number) => void;
  melt: () => void;
  land: () => void;
  crack: (which: number) => void;
  /** It is open; `grand` from 1 to 4. */
  open: (grand: number) => void;
  /** Another piece of it falls into place. */
  lock: (which: number) => void;
  /** A whole set. */
  fanfare: () => void;
  away: () => void;
};

const ladder = [784, 880, 1046, 1174, 1318, 1568, 1760, 2093, 2349, 2637];
const muted = "statoz.next.sports-web.shop-muted.v1";
/** Whether they turned it off, which the Shop remembers. */
export const isMuted = () => { try { return window.localStorage.getItem(muted) === "1"; } catch { return false; } };
export const keepMuted = (off: boolean) => { try { window.localStorage.setItem(muted, off ? "1" : "0"); } catch { /* It is only for this visit then. */ } };

export function createBuySound(): BuySound | null {
  const voice = createVoice();
  if (!voice) return null;
  const { tone, ring, wind, wake, mute, close } = voice;
  mute(isMuted());
  return {
    wake, mute, close,
    coin: (k) => ring(ladder[Math.min(ladder.length - 1, Math.floor(k * ladder.length))], 0.055, 0.22),
    rush: (seconds) => { wind(260, 3200, 0.3, seconds * 0.92, seconds * 0.12); tone(120, 0.16, seconds * 1.2, 0, 420); },
    melt: () => { tone(300, 0.5, 0.22, 0, 90); ring(1046, 0.16, 0.9); wind(3200, 500, 0.3, 0.01, 0.4); },
    land: () => { tone(120, 0.95, 0.6, 0, 34); ring(392, 0.2, 0.7); wind(900, 160, 0.4, 0.01, 0.3); },
    crack: (which) => { wind(5200, 1400, 0.42, 0.003, 0.1); tone(200 + which * 40, 0.4, 0.1, 0, 70); ring(1318 * 1.122 ** which, 0.1, 0.35); },
    open: (grand) => {
      tone(130, 0.95, 0.9, 0, 30);
      wind(6000, 700, 0.5, 0.004, 0.5);
      [523, 659, 784, 1046, 1318].slice(0, 2 + grand).forEach((pitch, i) => ring(pitch, 0.15, 1.3, 0.03 + i * 0.055));
      // The stands: louder for a better card.
      wind(620, 900, 0.1 + 0.1 * grand, 0.22, 1.2 + 0.4 * grand, 0.04);
    },
    lock: (which) => { tone(170, 0.7, 0.24, 0, 46); ring([1046, 1318, 1568][which] ?? 1568, 0.2, 0.9); },
    fanfare: () => [784, 1046, 1318, 1568, 2093].forEach((pitch, i) => { ring(pitch, 0.14, 1.1, i * 0.085); tone(pitch / 2, 0.1, 0.5, i * 0.085); }),
    away: () => wind(500, 2600, 0.16, 0.16, 0.26),
  };
}
