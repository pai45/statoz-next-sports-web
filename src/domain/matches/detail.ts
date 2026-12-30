import type { Sport } from "@/domain/sports";
import type {
  BoxScore,
  FeedEvent,
  InningsLine,
  MatchIntel,
  CricketWorm,
  LeagueTableExcerpt,
  MatchFormGuide,
  MatchHeadToHead,
  MatchMomentum,
  MatchScoreFlow,
  MatchPulse,
  MatchScorer,
  MatchTrace,
  StatLeader,
  MatchPlayerDossier,
  MatchShot,
  RunRatePoint,
  BasketballScoringEvent,
} from "./report";
import type {
  MatchPredictionLeaderboardEntry,
  PredictionQuiz,
} from "@/domain/predictions";
import type { F1RaceReport } from "./race";

export type MatchDetailOutcome = {
  id: string;
  label: string;
  code: string;
  probability: number;
  delta: number;
  color: string;
  ink: string;
};

export type MatchDetailMarket = {
  id: string;
  leagueId: string;
  leagueLabel: string;
  type: "match" | "future";
  question: string;
  context?: string;
  status: "open" | "live" | "closed";
  liveLabel?: string;
  closesLabel?: string;
  volumeOz: number;
  outcomes: MatchDetailOutcome[];
};

export type MatchDetailStat = {
  label: string;
  home: string;
  away: string;
  homeValue: number;
  awayValue: number;
};

export type MatchDetailTimelineEvent = {
  minute: string;
  side?: "home" | "away";
  type: "goal" | "yellow" | "red" | "substitution" | "score";
  player: string;
  secondary?: string;
  marker?: boolean;
  label?: string;
  scoreDisplay?: string;
  description?: string;
  /** The goal type and assist, or a card's reason: "Header · assist Pedro Neto", "Foul". */
  detail?: string;
};

/** A titled run of comparison rows: "Shots", "Passing". */
export type MatchStatGroup = { title: string; stats: MatchDetailStat[] };

export type MatchDetailCommentary = {
  minute: string;
  text: string;
  sequence?: number;
  kind?: string;
  side?: "home" | "away";
  teamName?: string;
  players?: string[];
};

export type MatchDetailPlayer = {
  /** ESPN athlete ID. Demo-only names do not have a dictionary entry. */
  playerId?: string;
  /** The player directory has no page for them, so the name links nowhere. */
  noProfile?: true;
  name: string;
  shortName?: string;
  number: number;
  role: string;
  captain?: boolean;
  formationPlace?: number;
};

export type MatchDetailLineup = {
  formation: string;
  players: MatchDetailPlayer[];
  /** The bench, in the order a manager would use it. */
  substitutes: MatchDetailPlayer[];
  /** A team sheet the competition has confirmed, rather than a projection. */
  confirmed: boolean;
};

export type MatchDetailScoreboard = {
  facts: Array<{ label: string; value: string }>;
  stats: MatchDetailStat[];
  timeline: MatchDetailTimelineEvent[];
  commentary: MatchDetailCommentary[];
  homeLineup: MatchDetailLineup;
  awayLineup: MatchDetailLineup;
  scoreRows: Array<{ label: string; home: string; away: string }>;
  sessions?: Array<{ label: string; results: string[] }>;
  driverStandings?: string[];
  /** The report the STATS tab leads with. */
  pulse: MatchPulse;
  intel: MatchIntel;
  /** Football momentum, basketball win probability, a cricket run race. */
  trace?: MatchTrace;
  /** Football only: minute-by-minute pressure. */
  momentum?: MatchMomentum;
  /** The four figures the overview leads with. */
  topStats?: MatchDetailStat[];
  /** Every published figure, grouped, for the team stats section. */
  statGroups?: MatchStatGroup[];
  /** Basketball only: the score against game time. */
  flow?: MatchScoreFlow;
  /** Cricket only: runs after every ball, per innings. */
  worm?: CricketWorm;
  form?: MatchFormGuide;
  headToHead?: MatchHeadToHead;
  table?: LeagueTableExcerpt;
  /** Cricket only: the chase against the required rate. */
  chase?: MatchTrace;
  scorers?: MatchScorer[];
  leaders?: StatLeader[];
  boxScore?: BoxScore;
  innings?: InningsLine[];
  feed?: FeedEvent[];
  shots?: MatchShot[];
  runRate?: Array<{
    innings: 1 | 2;
    teamId: string;
    points: RunRatePoint[];
  }>;
  players?: MatchPlayerDossier[];
  basketballShots?: BasketballScoringEvent[];
  race?: F1RaceReport;
  /**
   * Set when a fixture yet to start carries real pre-match figures (table,
   * form, season averages); without it the STATS tab keeps its placeholder.
   */
  preview?: boolean;
  /** Heads the comparison block when it holds more than the sport's usual figures. */
  statsTitle?: string;
};

/** Static, feature-owned data that makes a fixture's match-detail tabs complete. */
export type MatchDetailData = {
  /** The quiz sets the PREDICT tab lists, and the TOPS tab ranks. */
  quizzes: PredictionQuiz[];
  /** quizId -> the rivals already on that quiz's board. */
  leaderboard: Record<string, MatchPredictionLeaderboardEntry[]>;
  scoreboard: MatchDetailScoreboard;
};

/** Presentation data for one fixture competition. Its accent is brand data. */
export type MatchLeague = {
  id: string;
  sport: Sport;
  name: string;
  shortCode: string;
  accent: string;
};

export type SportFixtureCount = {
  live: number;
  total: number;
};
