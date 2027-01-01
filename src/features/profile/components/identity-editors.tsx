"use client";

import Image from "next/image";
import { useState } from "react";

import { accentVar, SelectableTile } from "@statoz/design-system/web";
import { useEconomy } from "@/features/economy";
import { allPlayerCards, portraitForCard } from "@/features/packs";
import { avatarOptions } from "@/features/onboarding";
import { bannerArt, faceCopy } from "@/features/shop/lib/shop-art";
import { shopBanners } from "@/mocks/shop";
import { publicAsset } from "@/shared/config";
import { Key, Modal } from "@/shared/ui";


/**
 * CUSTOMISE PROFILE and CHOOSE YOUR BANNER — the two editors the hero's pencils
 * open.
 *
 * Both hold their choice locally and commit on DONE, so backing out keeps what
 * was already saved. The tiles are the same control setup used, because picking
 * a face should not become a different act just because you are changing it.
 */

const cyan = accentVar("cyan");

export type AvatarEditorProps = {
  selectedId: string;
  onCancel: () => void;
  onSave: (avatarId: string) => void;
};

export function AvatarEditor({ selectedId, onCancel, onSave }: AvatarEditorProps) {
  const economy = useEconomy();
  const purchased = allPlayerCards.filter((card) => economy.owned.avatarIds.includes(card.id) && portraitForCard(card));
  const options = [...avatarOptions, ...purchased.map((card) => ({ id: card.id, label: card.shortName, src: faceCopy(portraitForCard(card)!) }))];
  const [chosen, setChosen] = useState(() => options.find((entry) => entry.id === selectedId)?.id ?? avatarOptions[0].id);
  const preview = options.find((avatar) => avatar.id === chosen) ?? avatarOptions[0];

  return (
    <Modal
      title="Your picture"
      size="full"
      onClose={onCancel}
      footer={
        <Key onPress={() => onSave(chosen)}>Done</Key>
      }
    >
      <div className="flex flex-col items-center px-5 pb-6 pt-5">
        {/* Live preview, so the choice is seen at the size it will be worn. */}
        <div
          className="relative size-27.5 overflow-hidden"
          style={{
            background: "var(--ds-color-background-elevated)",
            border: `2px solid ${cyan}`,
          }}
        >
          <Image
            src={publicAsset(preview.src)}
            alt={preview.label}
            fill
            sizes="7rem"
            className="object-cover object-top"
          />
        </div>

        <hr className="mt-5 h-px w-full border-0 bg-line-muted" />

        <div
          role="radiogroup"
          aria-label="Avatar"
          className="mt-5 grid w-full max-w-115 grid-cols-3 gap-4"
        >
          {options.map((avatar) => (
            <SelectableTile
              key={avatar.id}
              label={avatar.label}
              selected={avatar.id === chosen}
              onSelect={() => setChosen(avatar.id)}
              sealSize={26}
              className="aspect-square w-full"
            >
              <Image
                src={publicAsset(avatar.src)}
                alt=""
                fill
                sizes="(min-width: 640px) 8rem, 30vw"
                className="object-cover object-top"
              />
            </SelectableTile>
          ))}
        </div>
      </div>
    </Modal>
  );
}

export type BannerEditorProps = {
  selectedId: string;
  onCancel: () => void;
  onSave: (bannerId: string) => void;
};

export function BannerEditor({ selectedId, onCancel, onSave }: BannerEditorProps) {
  const economy = useEconomy();
  const banners = shopBanners.filter((banner) => economy.owned.bannerIds.includes(banner.id));
  const [chosen, setChosen] = useState(() => banners.find((banner) => banner.id === selectedId)?.id ?? economy.equipped.bannerId);

  return (
    <Modal
      title="Your banner"
      size="full"
      onClose={onCancel}
      footer={
        <Key onPress={() => onSave(chosen)}>Done</Key>
      }
    >
      <div
        role="radiogroup"
        aria-label="Banner"
        className="mx-auto flex w-full max-w-130 flex-col gap-4 px-5 py-5"
      >
        {banners.map((banner) => (
          <SelectableTile key={banner.id} label={banner.label} selected={banner.id === chosen} onSelect={() => setChosen(banner.id)} sealSize={28} className="aspect-[2.35] w-full">
            <Image src={publicAsset(bannerArt(banner, "stage"))} alt="" fill sizes="30rem" className="object-cover" />
            <span
              className={`absolute inset-x-0 bottom-0 truncate px-3 py-1.5 text-center font-display text-sm font-black ${banner.id === chosen ? "text-lime" : ""}`}
              style={{ background: "var(--ds-color-overlay-plate)" }}
            >{banner.label}</span>
          </SelectableTile>
        ))}
      </div>
    </Modal>
  );
}
