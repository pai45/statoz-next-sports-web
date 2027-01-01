/**
 * Who the player is, for the rest of the site: their name, look and standing,
 * and the profile of a rival. The top bar loads this, so no page is in it: a
 * route imports its page by its own path.
 */
export { playerDisplayName, usePlayerStanding, type PlayerStanding } from "./state/player-standing";

export { RivalDossierOverlay } from "./components/rival-dossier";
export { rivalDossier, type RivalDossier } from "./data/rival-dossier";

export { loadOrCreatePlayerTag, readProfileIdentity, resetProfileIdentity, saveAvatar, saveBanner, saveProfileSetup, useIsHydrated, useProfileIdentity } from "./state/profile-identity";

export type { ProfileIdentity } from "./types";
