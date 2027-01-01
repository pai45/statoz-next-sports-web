export type AvatarOption = {
  id: string;
  label: string;
  /** Portrait served from `public/assets/avatars`. */
  src: string;
};

export type { Club, FollowableLeague, FollowableTeam } from "@/domain/onboarding";
