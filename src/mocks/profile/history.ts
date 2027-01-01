import type { Sport } from "@/domain/sports";

/** The three tabs of the history page. */
export type HistorySection = "predict" | "pick" | "quizzes";

export type HistoryStatus =
  | "won"
  | "lost"
  | "live"
  | "pending"
  | "unresolved"
  | "voided";

export type PredictionHistoryRecord = {
  id: string;
  sport: Sport;
  matchId: string;
  status: Exclude<HistoryStatus, "voided">;
  submittedAt: string;
  answered: number;
  questions: number;
  correct: number;
  potentialXp: number;
  note: string;
};

export type PickHistoryRecord = {
  id: string;
  sport: Sport;
  matchId: string;
  marketId: string;
  market: string;
  outcome: string;
  status: HistoryStatus;
  submittedAt: string;
  stakeOz: number;
  probability: number;
  payoutOz: number;
  note: string;
};

/**
 * Presentation fixtures for the first web archive pass. The ids deliberately
 * point at the existing match catalog, which means these can be replaced by a
 * repository later without changing the history card contract.
 */
export const predictionHistoryRecords: PredictionHistoryRecord[] = [
  {
    id: "prediction-cfc-newcastle",
    sport: "football",
    matchId: "epl_cfc_new",
    status: "live",
    submittedAt: "2026-08-28T08:40:00.000Z",
    answered: 3,
    questions: 5,
    correct: 2,
    potentialXp: 120,
    note: "Locked while the match is in play.",
  },
  {
    id: "prediction-liverpool-city",
    sport: "football",
    matchId: "epl_liv_mci",
    status: "pending",
    submittedAt: "2026-08-27T18:10:00.000Z",
    answered: 5,
    questions: 5,
    correct: 0,
    potentialXp: 110,
    note: "All answers are in. Kickoff is next.",
  },
  {
    id: "prediction-france-england",
    sport: "football",
    matchId: "fifa_fra_eng_result",
    status: "won",
    submittedAt: "2026-08-24T16:20:00.000Z",
    answered: 5,
    questions: 5,
    correct: 4,
    potentialXp: 160,
    note: "Prediction settled with a clean read.",
  },
  {
    id: "prediction-mumbai-chennai",
    sport: "cricket",
    matchId: "1496576",
    status: "live",
    submittedAt: "2026-08-28T07:55:00.000Z",
    answered: 2,
    questions: 4,
    correct: 1,
    potentialXp: 140,
    note: "Live innings data is still updating.",
  },
  {
    id: "prediction-india-pakistan",
    sport: "cricket",
    matchId: "t20i_ind_pak",
    status: "lost",
    submittedAt: "2026-08-24T11:30:00.000Z",
    answered: 4,
    questions: 4,
    correct: 1,
    potentialXp: 130,
    note: "The result did not clear the prediction line.",
  },
  {
    id: "prediction-liberty-aces",
    sport: "basketball",
    matchId: "wnba_nyl_lva",
    status: "unresolved",
    submittedAt: "2026-08-25T17:12:00.000Z",
    answered: 4,
    questions: 5,
    correct: 2,
    potentialXp: 95,
    note: "Review is available while settlement catches up.",
  },
  {
    id: "prediction-phoenix-dallas",
    sport: "basketball",
    matchId: "wnba_phx_dal_result",
    status: "won",
    submittedAt: "2026-08-23T18:20:00.000Z",
    answered: 5,
    questions: 5,
    correct: 5,
    potentialXp: 75,
    note: "Perfect card on the finished fixture.",
  },
  {
    id: "prediction-alcaraz-djokovic",
    sport: "tennis",
    matchId: "atp_alc_djo_result",
    status: "won",
    submittedAt: "2026-08-24T10:04:00.000Z",
    answered: 4,
    questions: 4,
    correct: 3,
    potentialXp: 160,
    note: "Alcaraz-in-four call confirmed.",
  },
  {
    id: "prediction-swiatek-gauff",
    sport: "tennis",
    matchId: "wta_swi_gau",
    status: "pending",
    submittedAt: "2026-08-27T11:40:00.000Z",
    answered: 3,
    questions: 5,
    correct: 0,
    potentialXp: 125,
    note: "Finish the remaining questions before lock.",
  },
  {
    id: "prediction-belgian-gp",
    sport: "motorsport",
    matchId: "f1_belgian_gp",
    status: "unresolved",
    submittedAt: "2026-08-22T09:35:00.000Z",
    answered: 3,
    questions: 5,
    correct: 2,
    potentialXp: 180,
    note: "Race result is waiting for final review.",
  },
];

export const pickHistoryRecords: PickHistoryRecord[] = [
  {
    id: "pick-chelsea-live",
    sport: "football",
    matchId: "epl_cfc_new",
    marketId: "epl_cfc_new_result",
    market: "Chelsea vs Newcastle — full-time result?",
    outcome: "Chelsea",
    status: "live",
    submittedAt: "2026-08-25T18:42:00.000Z",
    stakeOz: 240,
    probability: 57,
    payoutOz: 0,
    note: "Position is live until the final whistle.",
  },
  {
    id: "pick-liverpool-pending",
    sport: "football",
    matchId: "epl_liv_mci",
    marketId: "epl_liv_mc_winner",
    market: "Liverpool vs Man City — full-time result?",
    outcome: "Liverpool",
    status: "pending",
    submittedAt: "2026-08-27T18:22:00.000Z",
    stakeOz: 180,
    probability: 41,
    payoutOz: 0,
    note: "Position is locked and waiting for kickoff.",
  },
  {
    id: "pick-philadelphia-won",
    sport: "football",
    matchId: "mls_phi_rbny",
    marketId: "mls_phi_rbny_result",
    market: "Philadelphia Union vs Red Bull New York result",
    outcome: "Philadelphia Union",
    status: "won",
    submittedAt: "2026-08-23T18:50:00.000Z",
    stakeOz: 200,
    probability: 56,
    payoutOz: 357,
    note: "Philadelphia's 3-1 win settled the position.",
  },
  {
    id: "pick-columbus-lost",
    sport: "football",
    matchId: "mls_clb_nyc",
    marketId: "mls_clb_nyc_result",
    market: "Columbus Crew vs New York City FC result",
    outcome: "Columbus Crew",
    status: "lost",
    submittedAt: "2026-08-24T00:48:00.000Z",
    stakeOz: 120,
    probability: 48,
    payoutOz: 0,
    note: "New York City FC took the settled result 2-1.",
  },
  {
    id: "pick-opener-review",
    sport: "cricket",
    matchId: "t20i_ind_pak",
    marketId: "ipl_opener_50",
    market: "Will the opener score 50+?",
    outcome: "Yes",
    status: "unresolved",
    submittedAt: "2026-08-24T15:40:00.000Z",
    stakeOz: 110,
    probability: 62,
    payoutOz: 0,
    note: "Awaiting official scorer confirmation.",
  },
  {
    id: "pick-ipl-sixes-live",
    sport: "cricket",
    matchId: "1496576",
    marketId: "ipl_sixes_over_12_5",
    market: "Over 17.5 sixes tonight?",
    outcome: "Over",
    status: "live",
    submittedAt: "2026-08-25T15:58:00.000Z",
    stakeOz: 180,
    probability: 58,
    payoutOz: 0,
    note: "The match is live and the sixes total is updating.",
  },
  {
    id: "pick-lakers-pending",
    sport: "basketball",
    matchId: "nba_lal_gsw",
    marketId: "nba_lal_gsw_winner",
    market: "Lakers vs Warriors result",
    outcome: "Warriors",
    status: "pending",
    submittedAt: "2026-08-25T20:14:00.000Z",
    stakeOz: 150,
    probability: 52,
    payoutOz: 0,
    note: "The market is open and the pick is locked.",
  },
  {
    id: "pick-alcaraz-pending",
    sport: "tennis",
    matchId: "atp_alc_sin",
    marketId: "atp_alc_sin_winner",
    market: "Carlos Alcaraz vs Jannik Sinner result",
    outcome: "Carlos Alcaraz",
    status: "pending",
    submittedAt: "2026-08-25T11:48:00.000Z",
    stakeOz: 300,
    probability: 55,
    payoutOz: 0,
    note: "Pick is locked ahead of first serve.",
  },
  {
    id: "pick-belgian-gp-won",
    sport: "motorsport",
    matchId: "f1_belgian_gp",
    marketId: "f1_belgian_gp_winner",
    market: "Who wins at Spa?",
    outcome: "Antonelli",
    status: "won",
    submittedAt: "2026-08-21T14:05:00.000Z",
    stakeOz: 160,
    probability: 17,
    payoutOz: 941,
    note: "Antonelli's win from pole settled the position.",
  },
  {
    id: "pick-gateway-refund",
    sport: "motorsport",
    matchId: "indy_gateway_500",
    marketId: "indy_gateway_fastest_lap",
    market: "Who sets the fastest lap at Gateway?",
    outcome: "Pato O'Ward",
    status: "voided",
    submittedAt: "2026-08-30T16:24:00.000Z",
    stakeOz: 90,
    probability: 34,
    payoutOz: 90,
    note: "Timing feed unavailable. Full stake returned.",
  },
];
