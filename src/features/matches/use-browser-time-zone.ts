'use client';

import { useSyncExternalStore } from 'react';

import { useProfileIdentity } from '@/features/profile/state/profile-identity';

import { clock12, clock24, type ClockFormat } from './clock-format';

const subscribe = () => () => {};
const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const serverTimeZone = () => 'UTC';

/** Where the reader is: the place they chose under Account, Match times, or else what the browser says. */
export function useBrowserTimeZone(): string {
  const device = useSyncExternalStore(subscribe, browserTimeZone, serverTimeZone);
  const { timeZoneId } = useProfileIdentity();
  return timeZoneId && timeZoneId !== 'device' ? timeZoneId : device;
}

/** How they like a time written, chosen in the same place. */
export const useClockFormat = (): ClockFormat => (useProfileIdentity().clock === '12' ? clock12 : clock24);
