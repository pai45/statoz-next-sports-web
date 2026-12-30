import type { MotorsportSession, MotorsportWeekend, SportMatch } from '@/domain/matches';
import { fixture, matchLeagues, team } from './definitions';
import { abuDhabiGpReport, bahrainGp2027Report, belgianGpReport, dutchGpReport, italianGpReport, qatarGpReport } from './details/f1';
import type { F1RaceReport } from '@/domain/matches';

const field = team('race-field', 'Race Field', 'GRID', '#314158', '#90a1b9');
const dutch = team('formula-1', 'Dutch Grand Prix', 'F1', '#e10600', '#ffffff');
const belgian = team('formula-1-belgium', 'Belgian Grand Prix', 'F1', '#e10600', '#f7c948');
const italian = team('formula-1-italy', 'Italian Grand Prix', 'F1', '#e10600', '#009246');
const gateway = team('indycar-gateway', 'Gateway 500', 'INDY', '#001489', '#d71920');

const dutchPractice = fixture('f1_dutch_practice', 'motorsport', 'f1', dutch, field, '2026-08-25T11:30:00.000Z', 'live', 90, 71400, { liveMinute: 38 });
const dutchRace = fixture('f1_dutch_gp', 'motorsport', 'f1', dutch, field, '2026-08-30T13:00:00.000Z', 'scheduled', 200, 189000);
const gatewayRace = fixture('indy_gateway_500', 'motorsport', 'indy', gateway, field, '2026-08-30T18:00:00.000Z', 'scheduled', 150, 82400);
const italianRace = fixture('600057442', 'motorsport', 'f1', italian, field, '2026-09-06T13:00:00.000Z', 'finished', 200, 201000, { homeScore: 'P1', awayScore: '53 LAPS', resultLine: 'P1 : Kimi Antonelli' });

/*
 * ESPN weekends. Qatar and Abu Dhabi move 103 days back onto the demo
 * timeline (6 Dec 2026 becomes the demo's 25 Aug), so Abu Dhabi stands where it
 * really is: practice and qualifying done, the race later today. ESPN has no
 * 2027 sessions yet; the Bahrain opener uses the published 12-14 March 2027
 * dates with ESPN's 2026 Bahrain session times.
 */
const demoShiftMs = 103 * 24 * 60 * 60 * 1000;
const shift = (iso: string, ms: number) => new Date(Date.parse(iso) + ms).toISOString();
const qatar = team('formula-1-qatar', 'Qatar Grand Prix', 'F1', '#8a1538', '#ffffff');
const abuDhabi = team('formula-1-abu-dhabi', 'Abu Dhabi Grand Prix', 'F1', '#e10600', '#00843d');
const bahrain = team('formula-1-bahrain', 'Bahrain Grand Prix', 'F1', '#ce1126', '#ffffff');
const raceStart = (report: F1RaceReport) => report.sessions.find(session => session.label === 'Race')?.startsAt ?? '';
const qatarRace = fixture(qatarGpReport.id, 'motorsport', 'f1', qatar, field, shift(raceStart(qatarGpReport), -demoShiftMs), 'finished', 200, 176000, { homeScore: 'P1', awayScore: `${qatarGpReport.circuit.laps} LAPS`, resultLine: `P1 : ${qatarGpReport.winner?.name ?? '—'}` });
const abuDhabiRace = fixture(abuDhabiGpReport.id, 'motorsport', 'f1', abuDhabi, field, shift(raceStart(abuDhabiGpReport), -demoShiftMs), 'scheduled', 220, 214000);
const bahrainSessionShiftMs = Date.parse('2027-03-12T11:30:00Z') - Date.parse('2026-04-10T11:30:00Z');
/* The real Belgian GP (ESPN 600057439, 17-19 Jul 2026) moves 35 days, Sunday to Sunday, onto the demo's 23 Aug. */
const belgianShiftMs = 35 * 24 * 60 * 60 * 1000;
const belgianRace = fixture('f1_belgian_gp', 'motorsport', 'f1', belgian, field, shift(raceStart(belgianGpReport), belgianShiftMs), 'finished', 180, 163000, { homeScore: 'P1', awayScore: `${belgianGpReport.circuit.laps} LAPS`, resultLine: `P1 : ${belgianGpReport.winner?.name ?? '—'}` });
const bahrainRace = fixture(bahrainGp2027Report.id, 'motorsport', 'f1', bahrain, field, '2027-03-14T15:00:00.000Z', 'scheduled', 200, 52000);

export const motorsportFixtures = [belgianRace, dutchPractice, dutchRace, gatewayRace, italianRace, qatarRace, abuDhabiRace, bahrainRace];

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

function raceWeekend(race: SportMatch, circuit?: string, sessions = [fixtureSession(race)], track?: string): MotorsportWeekend {
  return {
    id: race.id,
    raceId: race.id,
    title: race.home.name,
    series: matchLeagues.find(league => league.id === race.leagueId)?.name ?? race.leagueLabel,
    circuit,
    track,
    sessions,
  };
}

/** A weekend with an ESPN report: its circuit's name and outline, and its sessions. */
const reportWeekend = (report: F1RaceReport, race: SportMatch, sessions: MotorsportSession[]) => raceWeekend(race, report.circuit.fullName, sessions, report.circuit.asset.replace('-circuit.svg', '-line.svg'));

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

const sessionNames: Record<string, string> = { Qual: 'Qualifying', SS: 'Sprint qualifying', SR: 'Sprint' };

/** A weekend's sessions from its ESPN report: results where a session has run, the rest still to come. */
function espnSessions(report: F1RaceReport, race: SportMatch, shiftMs: number, schedule = report.sessions.map(session => ({ id: session.id, label: session.label, startsAt: session.startsAt }))): MotorsportSession[] {
  return schedule.map<MotorsportSession>(slot => {
    const session = report.sessions.find(candidate => candidate.id === slot.id);
    const isRace = slot.label === 'Race';
    const isQualifying = slot.label === 'Qual';
    const first = session?.classification[0];
    return {
      id: slot.id,
      fixtureId: isRace ? race.id : undefined,
      label: sessionNames[slot.label] ?? slot.label.replace(/^FP(\d+)$/, 'Practice $1'),
      startsAt: slot.startsAt ? shift(slot.startsAt, shiftMs) : undefined,
      status: first ? 'finished' : 'scheduled',
      result: first ? {
        headline: `${isRace ? 'Winner' : isQualifying ? 'Pole' : 'Fastest'} · ${first.name}`,
        podium: isRace ? session.classification.slice(0, 3) : undefined,
      } : undefined,
    };
  });
}

/** ESPN's 2026 Bahrain slots, moved onto the 2027 weekend. */
const bahrainSchedule = [
  { id: 'f1_bahrain_2027_fp1', label: 'FP1', startsAt: '2026-04-10T11:30:00Z' },
  { id: 'f1_bahrain_2027_fp2', label: 'FP2', startsAt: '2026-04-10T15:00:00Z' },
  { id: 'f1_bahrain_2027_fp3', label: 'FP3', startsAt: '2026-04-11T12:30:00Z' },
  { id: 'f1_bahrain_2027_qual', label: 'Qual', startsAt: '2026-04-11T16:00:00Z' },
  { id: 'f1_bahrain_2027_race', label: 'Race', startsAt: '2026-04-12T15:00:00Z' },
];

/** First practice is on in the demo. The real weekend (21-23 Aug 2026) moves seven days, onto the demo's race day. */
const dutchSessions = espnSessions(dutchGpReport, dutchRace, 7 * 24 * 60 * 60 * 1000)
  .map((session, index) => (index === 0 ? { ...fixtureSession(dutchPractice, session.label), id: session.id } : session));

export const motorsportWeekends = [
  reportWeekend(belgianGpReport, belgianRace, espnSessions(belgianGpReport, belgianRace, belgianShiftMs)),
  reportWeekend(dutchGpReport, dutchRace, dutchSessions),
  raceWeekend(gatewayRace, 'World Wide Technology Raceway', undefined, '/assets/motorsport/gateway-line.svg'),
  reportWeekend(italianGpReport, italianRace, italianSessions),
  reportWeekend(qatarGpReport, qatarRace, espnSessions(qatarGpReport, qatarRace, -demoShiftMs)),
  reportWeekend(abuDhabiGpReport, abuDhabiRace, espnSessions(abuDhabiGpReport, abuDhabiRace, -demoShiftMs)),
  reportWeekend(bahrainGp2027Report, bahrainRace, espnSessions(bahrainGp2027Report, bahrainRace, bahrainSessionShiftMs, bahrainSchedule)),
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
