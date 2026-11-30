'use client';

import Link from 'next/link';
import { ChevronRightIcon, MotorsportIcon } from '@statoz/design-system/web';
import { DiscoveryChrome, discoveryPlateClass } from '@statoz/design-system/web/components/data-display/discovery-card';
import type { MotorsportWeekend, SportMatch } from '@/domain/matches';
import { matchById, matchDemoAnchor } from '@/mocks/matches';
import { pickMarkets } from '@/mocks/picks';
import { useDemoNow } from '@/shared/hooks';
import { useEditorialEntrance } from '../editorial-entrance';
import {
  motorsportSessionStatus, selectWeekendUpdate, sessionLiveContext, sessionResultLabel,
  weekendHasOpenPicks, weekendScheduleId,
} from '../motorsport-weekend';
import { MatchParticipation } from './card-participation';
import { editorialSportStyle } from './editorial-presentation';
import { MotorsportSessionTime } from './motorsport-weekend-schedule';
import styles from './motorsport-weekend.module.css';

export function MotorsportWeekendCard({ weekend, match, compact }: {
  weekend: MotorsportWeekend;
  match: SportMatch;
  compact?: boolean;
}) {
  const entrance = useEditorialEntrance(`weekend:${weekend.id}:${Boolean(compact)}`);
  const now = useDemoNow(matchDemoAnchor) ?? Date.parse(matchDemoAnchor);
  const { status, focus, race, latestResult } = selectWeekendUpdate(weekend);
  const active = status === 'live' || status === 'suspended';
  const disruption = status === 'delayed' || status === 'postponed';
  const headline = focus?.status === 'finished' && status === 'finished' ? sessionResultLabel(focus) : undefined;
  const context = active && focus ? sessionLiveContext(focus) : '';
  const podium = !compact && headline && focus?.result?.podium;
  const upcomingRace = active && race?.id !== focus?.id && race?.status === 'scheduled' ? race : undefined;
  const previewSessions = weekend.sessions.filter(session => session.id !== focus?.id && session.id !== upcomingRace?.id);
  const focusSession = weekend.sessions.find(session => session.id === focus?.id);
  const activitySessions = [...new Set([focusSession, race, ...weekend.sessions])].flatMap(session => {
    if (!session?.fixtureId) return [];
    const fixture = session.fixtureId === match.id ? match : matchById(session.fixtureId);
    return fixture ? [{ match: fixture, label: weekend.sessions.length > 1 ? session.label : undefined }] : [];
  });

  return (
    <Link
      ref={entrance}
      href={`/matches/${weekend.raceId}#${weekendScheduleId}`}
      className={`${discoveryPlateClass} ${styles.card}`}
      style={editorialSportStyle('motorsport')}
      data-kind="match"
      data-sport="motorsport"
      data-weekend={weekend.id}
      data-compact={compact || undefined}
    >
      <DiscoveryChrome />
      <span className={styles.header}>
        <span className={styles.series}><MotorsportIcon size={16} aria-hidden />{weekend.series}</span>
        <span className={styles.status} data-status={status}>{motorsportSessionStatus(status)}</span>
      </span>
      <div className={styles.identity}>
        <h3>{weekend.title}</h3>
        {weekend.circuit && <p>{weekend.circuit}</p>}
      </div>
      <div className={styles.update}>
        {headline ? <strong>{headline}</strong> : (
          <strong>{focus ? `${status === 'scheduled' ? 'Next · ' : ''}${focus.label}` : 'Schedule pending'}</strong>
        )}
        {focus && status === 'scheduled' && <MotorsportSessionTime startsAt={focus.startsAt} />}
        {disruption && <MotorsportSessionTime startsAt={focus?.status === status ? focus.startsAt : undefined} fallback="New time TBA" />}
        {context && <span>{context}</span>}
      </div>
      {compact && upcomingRace && (
        <p className={styles.secondary}>{upcomingRace.label} · <MotorsportSessionTime startsAt={upcomingRace.startsAt} /></p>
      )}
      {!compact && latestResult && <p className={styles.secondary}>{sessionResultLabel(latestResult)}</p>}
      {podium && podium.length > 1 && (
        <ol className={styles.preview} aria-label="Podium">
          {podium.map(driver => <li key={driver.position}>P{driver.position} <b>{driver.name}</b></li>)}
        </ol>
      )}
      {!compact && !podium && !weekend.status && weekend.sessions.length > 1 && (
        <ul className={styles.preview} aria-label="Schedule preview">
          {upcomingRace && <li>{upcomingRace.label} · <MotorsportSessionTime startsAt={upcomingRace.startsAt} /></li>}
          {previewSessions.map(session => {
            const sessionStatus = motorsportSessionStatus(session.status);
            return <li key={session.id}>
              {session.label}{session.status === 'cancelled' ? ` · ${sessionStatus}` : <span className="sr-only">, {sessionStatus}</span>}
            </li>;
          })}
        </ul>
      )}
      <span className={styles.footer}>
        <span className={styles.action}>View weekend <ChevronRightIcon size={14} aria-hidden /></span>
        {weekendHasOpenPicks(weekend, pickMarkets, now) && <span className={styles.picks}>Picks open</span>}
      </span>
      <MatchParticipation match={match} sessions={activitySessions} />
    </Link>
  );
}
