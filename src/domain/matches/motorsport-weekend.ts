import type { MatchStatus } from './match';

export type MotorsportSessionStatus = MatchStatus | 'delayed' | 'suspended' | 'postponed' | 'cancelled';

export type MotorsportSession = {
  id: string;
  label: string;
  fixtureId?: string;
  startsAt?: string;
  status: MotorsportSessionStatus;
  live?: {
    phase?: string;
    control?: string;
    leader?: string;
    timeRemaining?: string;
    laps?: { current: number; total?: number };
  };
  result?: {
    headline: string;
    provisional?: boolean;
    podium?: { position: number; name: string }[];
  };
};

export type MotorsportWeekend = {
  id: string;
  raceId: string;
  title: string;
  series: string;
  circuit?: string;
  /** The circuit's outline, drawn in one line. */
  track?: string;
  status?: 'postponed' | 'cancelled';
  sessions: MotorsportSession[];
};
