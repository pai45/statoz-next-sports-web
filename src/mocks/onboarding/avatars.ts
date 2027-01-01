import { seedHash } from "@/shared/utils";

import type { AvatarOption } from "@/features/onboarding/types";

/** The faces a new player picks their dossier portrait from. */
export const avatarOptions: AvatarOption[] = [
  { id: "adams", label: "Adams", src: "/assets/avatars/adams.webp" },
  { id: "bellingham", label: "Bellingham", src: "/assets/avatars/bellingham.webp" },
  { id: "raphinha", label: "Raphinha", src: "/assets/avatars/raphinha.webp" },
  { id: "camavinga", label: "Camavinga", src: "/assets/avatars/camavinga.webp" },
  { id: "ndiaye", label: "Ndiaye", src: "/assets/avatars/ndiaye.webp" },
  { id: "rodri", label: "Rodri", src: "/assets/avatars/rodri.webp" },
];

export function avatarOptionById(id: string | undefined): AvatarOption {
  return avatarOptions.find((avatar) => avatar.id === id) ?? avatarOptions[0];
}

/** The rivals have been to the Shop, so no two of them look alike. Pictures in /assets/shop/faces. */
const rivalFaces: Record<string, string> = {
  jarvis: "motorsport/lewis-hamilton", Vortex: "basketball/anthony_edwards", NeoStrike: "football/HAALAND", PhantomX: "basketball/victor_wembanyama",
  Blaze: "football/ISAK", Titan: "basketball/giannis_antetokounmpo", EchoZero: "tennis/jannik-sinner", Reaper: "cricket/rashid_khan",
  NovaQ: "football/MBAPPE", Falcon9: "motorsport/max-verstappen", Striker: "football/SALAH", Diwakar: "cricket/jasprit_bumrah",
  monika: "tennis/aryna-sabalenka", Raja2000: "cricket/virat_kohli", Invincible51: "basketball/nikola_jokic", rocky: "cricket/hardik_pandya",
  Mirage: "tennis/coco-gauff", Zenith: "motorsport/lando-norris", Ghost: "football/MUSIALA", Drift: "motorsport/charles-leclerc",
  Volt: "tennis/carlos-alcaraz", Comet: "football/SAKA", Rookie7: "football/PALMER",
};

/**
 * The face a display name always wears: the same one on a leaderboard row, on
 * the podium and in their dossier. A name without one of its own gets a free
 * face, picked by the name.
 */
export function avatarForName(name: string): AvatarOption {
  const face = rivalFaces[name];
  if (face) return { id: `rival-${name}`, label: name, src: `/assets/shop/faces/${face}.webp` };
  return avatarOptions[seedHash(name) % avatarOptions.length];
}
