import type { MotorsportSession, MotorsportWeekend, SportMatch } from '@/domain/matches';
import { fixture, matchLeagues, team } from './definitions';
import { italianGpReport } from './details/f1';

const field = team('race-field', 'Race Field', 'GRID', '#314158', '#90a1b9');
const dutch = team('formula-1', 'Dutch Grand Prix', 'F1', '#e10600', '#ffffff');
const belgian = team('formula-1-belgium', 'Belgian Grand Prix', 'F1', '#e10600', '#f7c948');
const italian = team('formula-1-italy', 'Italian Grand Prix', 'F1', '#e10600', '#009246');
const gateway = team('indycar-gateway', 'Gateway 500', 'INDY', '#001489', '#d71920');

const belgianRace = fixture('f1_belgian_gp', 'motorsport', 'f1', belgian, field, '2026-08-22T13:00:00.000Z', 'finished', 180, 163000, { resultLine: 'Verstappen won from pole' });
const dutchPractice = fixture('f1_dutch_practice', 'motorsport', 'f1', dutch, field, '2026-08-25T11:30:00.000Z', 'live', 90, 71400, { liveMinute: 38 });
const dutchRace = fixture('f1_dutch_gp', 'motorsport', 'f1', dutch, field, '2026-08-30T13:00:00.000Z', 'scheduled', 200, 189000);
const gatewayRace = fixture('indy_gateway_500', 'motorsport', 'indy', gateway, field, '2026-08-30T18:00:00.000Z', 'scheduled', 150, 82400);
const italianRace = fixture('600057442', 'motorsport', 'f1', italian, field, '2026-09-06T13:00:00.000Z', 'finished', 200, 201000, { homeScore: 'P1', awayScore: '53 LAPS', resultLine: 'P1 : Kimi Antonelli' });

export const motorsportFixtures = [belgianRace, dutchPractice, dutchRace, gatewayRace, italianRace];

function fixtureSession(match: SportMatch, label = 'Race'): MotorsportSession {
  return {
    id: match.id,
    fixtureId: match.id,
    label,
    startsAt: match.kickoff,
    status: match.status,
    result: match.status === 'finished' && match.resultLine ? { headline: match.resultLine } : undefined,
  };
}

function raceWeekend(race: SportMatch, circuit?: string, sessions = [fixtureSession(race)]): MotorsportWeekend {
  return {
    id: race.id,
    raceId: race.id,
    title: race.home.name,
    series: matchLeagues.find(league => league.id === race.leagueId)?.name ?? race.leagueLabel,
    circuit,
    sessions,
  };
}

const italianSessions = italianGpReport.sessions.map<MotorsportSession>(session => {
  const isRace = session.label === 'Race';
  const isQualifying = session.label === 'Qual';
  const first = session.classification[0];
  return {
    id: session.id,
    fixtureId: isRace ? italianRace.id : undefined,
    label: isQualifying ? 'Qualifying' : session.label.replace(/^FP(\d+)$/, 'Practice $1'),
    startsAt: session.startsAt,
    status: 'finished',
    result: first ? {
      headline: `${isRace ? 'Winner' : isQualifying ? 'Pole' : 'Fastest'} · ${first.name}`,
      podium: isRace ? session.classification.slice(0, 3) : undefined,
    } : undefined,
  };
});

export const motorsportWeekends = [
  raceWeekend(belgianRace, 'Circuit de Spa-Francorchamps'),
  raceWeekend(dutchRace, 'Zandvoort', [fixtureSession(dutchPractice, 'Practice'), fixtureSession(dutchRace)]),
  raceWeekend(gatewayRace, 'World Wide Technology Raceway'),
  raceWeekend(italianRace, italianGpReport.circuit.fullName, italianSessions),
];

const weekendByFixture = new Map<string, MotorsportWeekend>();
for (const weekend of motorsportWeekends) {
  weekendByFixture.set(weekend.raceId, weekend);
  for (const session of weekend.sessions) {
    if (session.fixtureId) weekendByFixture.set(session.fixtureId, weekend);
  }
}

export function motorsportWeekendFor(match: SportMatch): MotorsportWeekend | undefined {
  if (match.sport === 'motorsport') return weekendByFixture.get(match.id) ?? raceWeekend(match);
}

export function groupMotorsportFixtures(fixtures: SportMatch[]): SportMatch[] {
  const representatives = new Map<string, SportMatch>();
  for (const match of fixtures) {
    const weekend = motorsportWeekendFor(match);
    if (!weekend) {
      representatives.set(match.id, match);
    } else if (!representatives.has(weekend.id)) {
      const race = motorsportFixtures.find(fixture => fixture.id === weekend.raceId) ?? match;
      representatives.set(weekend.id, race);
    }
  }
  return [...representatives.values()];
}
