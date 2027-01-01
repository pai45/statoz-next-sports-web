"use client";
import { typography } from "@statoz/design-system/web/tokens/typography";

import { useState, useSyncExternalStore } from "react";

import {
  accentVar,
  ChevronRightIcon,
  GlobeIcon,
  RadioBlankIcon,
  RadioCheckedIcon,
  withAlpha,
} from "@statoz/design-system/web";
import { Modal } from "@/shared/ui";

import {
  deviceTimeZoneDescription,
  deviceTimeZoneId,
  timeZoneOptionById,
  timeZoneOptions,
} from "../data/time-zones";
import { saveTimeZone } from "../state/profile-identity";

import styles from "./clubhouse.module.css";

/**
 * SET UP YOUR LOCAL TIME ZONE — what every kick-off on the app is printed in.
 *
 * The device option is resolved in an effect rather than during render: the
 * server has no idea what zone the player is in, and reading it while rendering
 * would make the markup disagree with the browser.
 */

const cyan = accentVar("cyan");

export type TimeZoneCardProps = {
  selectedId: string | null;
};

export function TimeZoneCard({ selectedId }: TimeZoneCardProps) {
  const [picking, setPicking] = useState(false);
  const deviceZone = useDeviceTimeZone();

  const chosen = selectedId !== null;
  const subtitle = !chosen
    ? "Choose your local time zone"
    : selectedId === deviceTimeZoneId
      ? `Device · ${deviceZone}`
      : describe(selectedId);

  return (
    <>
      <button type="button" onClick={() => setPicking(true)} className={styles.row}>
        <GlobeIcon size={21} />
        <span>Time zone<small>{subtitle}</small></span>
        <ChevronRightIcon size={20} />
      </button>

      {picking ? (
        <TimeZonePicker
          selectedId={selectedId}
          deviceZone={deviceZone}
          onClose={() => setPicking(false)}
          onSelect={(id) => {
            saveTimeZone(id);
            setPicking(false);
          }}
        />
      ) : null}
    </>
  );
}

function describe(id: string): string {
  const option = timeZoneOptionById(id);
  return option ? `${option.label} · ${option.utcOffset}` : "Choose your local time zone";
}

const neverChanges = () => () => {};

/**
 * The browser's own zone.
 *
 * Read through a store rather than an effect because that is what it is: an
 * external system the server cannot see. The server snapshot is empty, so the
 * markup matches, and the real answer arrives on hydration.
 */
function useDeviceTimeZone(): string {
  return useSyncExternalStore(
    neverChanges,
    () => deviceTimeZoneDescription(),
    () => "",
  );
}

function TimeZonePicker({
  selectedId,
  deviceZone,
  onClose,
  onSelect,
}: {
  selectedId: string | null;
  deviceZone: string;
  onClose: () => void;
  onSelect: (id: string) => void;
}) {
  return (
    <Modal
      title="Time zone"
      onClose={onClose}
    >
      <div role="radiogroup" aria-label="Time zone" className="py-2">
        <TimeZoneOptionRow
          label="Use device time zone"
          subtitle={deviceZone || "Reading the browser…"}
          selected={selectedId === deviceTimeZoneId}
          onSelect={() => onSelect(deviceTimeZoneId)}
        />

        <p
          className="px-4.5 pb-1.5 pt-3 font-display font-black leading-none text-muted"
          style={{ fontSize: typography.sizeRem.p10, letterSpacing: "var(--ds-tracking-wide)" }}
        >
          OR CHOOSE A CITY
        </p>

        {timeZoneOptions.map((option) => (
          <TimeZoneOptionRow
            key={option.id}
            label={option.label}
            subtitle={option.utcOffset}
            selected={selectedId === option.id}
            onSelect={() => onSelect(option.id)}
          />
        ))}
      </div>
    </Modal>
  );
}

function TimeZoneOptionRow({
  label,
  subtitle,
  selected,
  onSelect,
}: {
  label: string;
  subtitle: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const Radio = selected ? RadioCheckedIcon : RadioBlankIcon;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className="flex w-full cursor-pointer items-center gap-3 py-2.75 pl-4.5 pr-4 text-left transition-colors hover:bg-white/4"
      style={{ background: selected ? withAlpha(cyan, 0.08) : undefined }}
    >
      <span className="min-w-0 flex-1">
        <span
          className="block truncate text-md font-semibold leading-none"
          style={{ color: selected ? cyan : "var(--ds-color-text-default)" }}
        >
          {label}
        </span>
        <span className="mt-0.75 block truncate text-xs leading-none text-muted">
          {subtitle}
        </span>
      </span>
      <Radio
        size={19}
        style={{ color: selected ? cyan : "var(--ds-color-text-muted)" }}
      />
    </button>
  );
}
