'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ChevronRightIcon } from '@statoz/design-system/web';
import type { MotorsportWeekend } from '@/domain/matches';
import { matchById } from '@/mocks/matches';
import {
  motorsportSessionStatus, selectWeekendUpdate, sessionForWeekend, sessionLiveContext, sessionResultLabel,
  sessionStartLabel, weekendScheduleId,
} from '../motorsport-weekend';
import { useBrowserTimeZone, useClockFormat } from '../use-browser-time-zone';
import styles from './motorsport-weekend.module.css';

export function MotorsportSessionTime({ startsAt, fallback = 'Time TBA' }: { startsAt?: string; fallback?: string }) {
  const timeZone = useBrowserTimeZone(), format = useClockFormat();
  const label = sessionStartLabel(startsAt, timeZone, format);
  return label ? <time dateTime={startsAt}>{label}</time> : <span>{fallback}</span>;
}

export function MotorsportWeekendSchedule({ weekend, currentFixtureId }: {
  weekend: MotorsportWeekend;
  currentFixtureId: string;
}) {
  const { focus } = selectWeekendUpdate(weekend);
  const headingId = `${weekendScheduleId}-heading`;
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const focusSchedule = () => {
      if (window.location.hash === `#${weekendScheduleId}`) section.current?.focus({ preventScroll: true });
    };
    focusSchedule();
    window.addEventListener('hashchange', focusSchedule);
    return () => window.removeEventListener('hashchange', focusSchedule);
  }, []);
  return (
    <section ref={section} className={styles.schedule} id={weekendScheduleId} aria-labelledby={headingId} tabIndex={-1}>
      <h2 id={headingId}>Weekend schedule</h2>
      <p className={styles.secondary}>{[weekend.series, weekend.circuit].filter(Boolean).join(' · ')}</p>
      {weekend.status && <p className={styles.status} data-status={weekend.status}>{motorsportSessionStatus(weekend.status)}</p>}
      {weekend.sessions.length ? (
        <ol className={styles.scheduleList}>
          {weekend.sessions.map(item => {
            const session = sessionForWeekend(weekend, item);
            const disruption = session.status === 'postponed' || session.status === 'delayed';
            const active = session.status === 'live' || session.status === 'suspended';
            const href = session.fixtureId && session.fixtureId !== currentFixtureId && matchById(session.fixtureId)
              ? `/matches/${session.fixtureId}`
              : null;
            const content = <>
              <span className={styles.scheduleSession}>
                <strong>{session.label}</strong>
                {session.status !== 'cancelled' && <span className={styles.secondary}>
                  <MotorsportSessionTime startsAt={session.startsAt} fallback={disruption ? 'New time TBA' : 'Time TBA'} />
                </span>}
              </span>
              <span className={styles.status} data-status={session.status}>{motorsportSessionStatus(session.status)}</span>
              {session.status === 'finished' && <span className={styles.scheduleUpdate}>{sessionResultLabel(session)}</span>}
              {active && session.live && <span className={styles.scheduleUpdate}>{sessionLiveContext(session)}</span>}
              {href && <ChevronRightIcon size={14} className={styles.sessionArrow} aria-hidden />}
            </>;
            return <li key={session.id} data-current={focus?.id === session.id || undefined}>
              {href ? <Link href={href} className={styles.scheduleRow}>{content}</Link> : <div className={styles.scheduleRow}>{content}</div>}
            </li>;
          })}
        </ol>
      ) : <p className={styles.secondary}>Session schedule pending</p>}
    </section>
  );
}
