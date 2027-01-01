import type { MotorsportSession, MotorsportWeekend } from '@/domain/matches';
import { marketCanBuy, type PickMarket } from '@/domain/predictions';

import { clock24, type ClockFormat } from './clock-format';

const sessionLabels = {
  scheduled: 'Upcoming',
  live: 'Live',
  finished: 'Complete',
  delayed: 'Delayed',
  suspended: 'Suspended',
  postponed: 'Postponed',
  cancelled: 'Cancelled',
} satisfies Record<MotorsportSession['status'], string>;

export const weekendScheduleId = 'weekend-schedule';

export function motorsportSessionStatus(status: MotorsportSession['status']): string {
  return sessionLabels[status];
}

export function sessionForWeekend(weekend: MotorsportWeekend, session: MotorsportSession): MotorsportSession {
  if (!weekend.status || session.status === 'finished' || session.status === 'cancelled' || session.status === weekend.status) return session;
  return { ...session, status: weekend.status, startsAt: undefined };
}

export function selectWeekendUpdate(weekend: MotorsportWeekend) {
  const race = weekend.sessions.find(session => session.fixtureId === weekend.raceId);
  const active = weekend.sessions.find(session => session.status === 'live' || session.status === 'suspended');
  const next = weekend.sessions.find(session => session.status === 'scheduled' || session.status === 'delayed' || session.status === 'postponed');
  const latestResult = weekend.sessions.findLast(session => session.status === 'finished' && session.result);
  if (weekend.status) return { status: weekend.status, focus: race && sessionForWeekend(weekend, race), race };
  if (active) return { status: active.status, focus: active, race };
  if (next) return { status: next.status, focus: next, race, latestResult };
  return { status: race?.status ?? 'scheduled', focus: race, race };
}

export function weekendHasOpenPicks(weekend: MotorsportWeekend, markets: PickMarket[], now: number): boolean {
  if (weekend.status) return false;
  const fixtureIds = new Set(weekend.sessions.flatMap(session =>
    session.fixtureId && session.status !== 'finished' && session.status !== 'cancelled' && session.status !== 'postponed'
      ? [session.fixtureId]
      : [],
  ));
  return markets.some(market => market.matchId && fixtureIds.has(market.matchId) && market.outcomes.length > 0
    && marketCanBuy(market) && (market.closesAt == null || Date.parse(market.closesAt) > now));
}

export function sessionLiveContext(session: MotorsportSession): string {
  const live = session.live;
  if (!live) return '';
  const laps = live.laps && (live.laps.total == null
    ? `Lap ${live.laps.current}`
    : `Lap ${live.laps.current}/${live.laps.total}`);
  return [live.control, live.phase, laps ?? live.timeRemaining, live.leader && `Leader · ${live.leader}`]
    .filter(Boolean).join(' · ');
}

function validStart(value?: string): number | undefined {
  const time = Date.parse(value ?? '');
  return Number.isFinite(time) ? time : undefined;
}

export function sessionStartLabel(value: string | undefined, timeZone: string, format: ClockFormat = clock24): string {
  const time = validStart(value);
  if (time == null) return '';
  const date = new Intl.DateTimeFormat('en-GB', {
    timeZone, weekday: 'short', day: 'numeric', month: 'short',
  }).format(time);
  const indianTime = timeZone === 'Asia/Kolkata' || timeZone === 'Asia/Calcutta';
  const clock = new Intl.DateTimeFormat(indianTime ? 'en-IN' : 'en-GB', {
    timeZone, ...format, timeZoneName: 'short',
  }).format(time);
  return `${date} · ${clock}`;
}

export function sessionResultLabel(session: MotorsportSession): string {
  const { result } = session;
  if (!result) return 'Results pending';
  return result.provisional ? `${result.headline} (provisional)` : result.headline;
}
