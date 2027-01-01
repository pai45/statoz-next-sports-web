import { seedHash } from "@/shared/utils";

/** What a rival wears round their face: a frame if they have one on, and the banner behind them. */
export type RivalLook = { frameId: string | null; bannerId: string };

const football = "stadium_night", basketball = "hardwood", cricket = "floodlights";

/** They have been to the Shop for more than a face (`rivalFaces`). Frame and banner of one team give that team's light. */
const rivalLooks: Record<string, readonly [frameId: string | null, bannerId: string]> = {
  jarvis: ["frame_fer", "ferrari"], Vortex: ["frame_dal", "nebula"], NeoStrike: ["frame_mc", football], PhantomX: [null, basketball],
  Blaze: ["frame_liv", football], Titan: ["frame_mia", basketball], EchoZero: ["frame_sinner", "green_red"], Reaper: [null, cricket],
  NovaQ: ["frame_rma", football], Falcon9: ["frame_rbr", "red_bull_racing"], Striker: ["frame_liv", football], Diwakar: ["frame_ind", cricket],
  monika: [null, "sunburst"], Raja2000: ["frame_ind", cricket], Invincible51: [null, basketball], rocky: ["frame_ind", cricket],
  Mirage: [null, "nebula"], Zenith: ["frame_mcl", "mclaren"], Ghost: ["frame_bay", football], Drift: ["frame_fer", "ferrari"],
  Volt: ["frame_alcaraz", "sunburst"], Comet: ["frame_ars", football], Rookie7: ["frame_cfc", football],
};

const plain = [football, "nebula", basketball, cricket, "sunburst"];

/** The same look wherever a name appears. Somebody without one of their own has a plain banner, picked by the name. */
export function rivalLook(name: string): RivalLook {
  const [frameId, bannerId] = rivalLooks[name] ?? [null, plain[seedHash(name) % plain.length]];
  return { frameId, bannerId };
}
