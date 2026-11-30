"use client";

import { useRouter } from "next/navigation";

import { ChevronLeftIcon } from "@statoz/design-system/web";

/**
 * How To Play opens from Quiz, Picks, game lobbies and Profile, so its back
 * arrow returns to wherever the player came from — home on a cold open.
 */
export function HowToPlayBackLink({ fallback = "/" }: { fallback?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      className="grid h-9 w-9 place-items-center text-default hover:bg-overlay-subtle"
    >
      <ChevronLeftIcon size={22} />
    </button>
  );
}
