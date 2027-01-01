"use client";

import { useState } from "react";

import type { Sport } from "@/domain/sports";
import { ClubPicker } from "@/features/onboarding/components/club-picker";
import { Key, Modal } from "@/shared/ui";

/** The same picker as when signing up. Nothing is kept until it is saved. */
export function FollowingEditor({ clubs, sport, onCancel, onSave }: { clubs: readonly string[]; sport: Sport; onCancel: () => void; onSave: (clubs: string[]) => void }) {
  const [chosen, setChosen] = useState<string[]>([...clubs]);
  return (
    <Modal title="Your clubs" size="full" onClose={onCancel} footer={<Key onPress={() => onSave(chosen)}>Save</Key>}>
      <div className="px-4 pb-4 pt-3.5"><ClubPicker value={chosen} sport={sport} onChange={setChosen} /></div>
    </Modal>
  );
}
