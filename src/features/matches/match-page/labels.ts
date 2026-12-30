import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";
import { answerLabel, type QuizQuestion } from "@/domain/predictions";

/** "45'+3'" reads as "45+3′". */
export const minuteText = (stamp: string) => stamp.replace(/'(\+\d+)'?$/, "$1").replace(/'$/, "") + (/^\d/.test(stamp) ? "′" : "");

export const ordinal = (value: number) => `${value}${value % 100 > 10 && value % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][value % 10] ?? "th"}`;

/** The league as people say it: "English Premier League" is the Premier League. */
export const leagueName = (competition: string) => competition.replace(/^\d{4}(?:-\d{2,4})?\s+/, "").replace(/^English /, "").replace(/^FIFA /, "").replace(/^Women's National Basketball Association$/, "WNBA").replace(/^National Basketball Association$/, "NBA").replace(/\s*\/\/.*$/, "");

/** "E. Martínez" is "Martínez" on a shirt; a player known by one name keeps it. */
export const shirtName = (player: { name: string; shortName?: string }) => (player.shortName ?? player.name).replace(/^\S+\.\s*/, "");

/** "Shai Gilgeous-Alexander" is "S. Gilgeous-Alexander" in a list; a player known by one name keeps it. */
export const initialName = (name: string) => name.replace(/^(\p{L})[^\s.]+\s+(?=\S)/u, "$1. ");

/** Shirt names for everyone on either sheet, by the full name the events use. */
export function shirtNames(scoreboard: MatchDetailScoreboard): (name: string) => string {
  const names = new Map([scoreboard.homeLineup, scoreboard.awayLineup].flatMap((lineup) => [...lineup.players, ...lineup.substitutes]).map((player) => [player.name, shirtName(player)]));
  return (name) => names.get(name) ?? name;
}

/** Football asks from a bank, so an id means the same question everywhere. */
const questionLabels: Record<string, (home: string, away: string) => string> = {
  q1: () => "Who wins?",
  q2: () => "First to score",
  q3: () => "A red card",
  exact_score: () => "Full-time score",
  match_result_mcq: () => "Who wins?",
  match_three_or_more_goals: () => "3 or more goals",
  match_ends_in_draw: () => "Ends in a draw",
  both_teams_to_score: () => "Both teams score",
  first_scorer_wins: () => "First to score wins",
  halftime_leader_wins: () => "Half-time leader wins",
  match_has_red_card: () => "A red card",
  match_over_4_yellow_cards: () => "4 or more yellow cards",
  first_goal_before_30: () => "A goal before 30′",
  match_over_8_corners: () => "More than 8 corners",
  team_wins_match: (home) => `${home} win`,
  team_clean_sheet: (home) => `${home} clean sheet`,
  team_scores_two_plus: (_, away) => `${away} score 2 or more`,
  team_possession_over_60: (home) => `${home} over 60% possession`,
  team_five_plus_shots_on_target: (_, away) => `${away} 5 or more on target`,
  team_red_card_a: (home) => `${home} red card`,
  team_red_card_b: (_, away) => `${away} red card`,
  team_yellow_card_a: (home) => `${home} yellow card`,
  team_yellow_card_b: (_, away) => `${away} yellow card`,
  team_ten_plus_fouls: (home) => `${home} 10 or more fouls`,
  team_five_plus_corners: (home) => `${home} 5 or more corners`,
  halftime_leader_mcq: () => "Half-time leader",
  first_goal_team_mcq: () => "First to score",
  total_goals_range_mcq: () => "Total goals",
  total_yellow_cards_range_mcq: () => "Yellow cards",
  total_cards_range_mcq: () => "Total cards",
  total_corners_range_mcq: () => "Total corners",
  first_goal_window_mcq: () => "First goal",
  team_goals_range_mcq: (home) => `${home} goals`,
  team_shots_range_mcq: (home) => `${home} shots`,
  team_corners_range_mcq: (home) => `${home} corners`,
};

/** The other sports number their questions in each quiz, so theirs go by sport and quiz. */
const sportLabels: Record<string, string> = {
  "basketball.main.q1": "Who wins?",
  "basketball.main.q2": "Total points",
  "basketball.main.q3": "Winning margin",
  "cricket.main.q1": "The toss",
  "cricket.main.q2": "Total sixes",
  "cricket.main.q3": "Who wins?",
  "cricket.main.q4": "An opener makes 50",
  "cricket.events.q1": "Better powerplay",
  "cricket.events.q2": "Total wickets",
  "cricket.events.q3": "Goes to the last over",
  "motorsport.main.q1": "Who wins?",
  "motorsport.main.pole_wins": "Pole wins",
  "motorsport.bonus.retirements": "Retirements",
  "motorsport.bonus.winning_gap": "Winning gap",
};

export const questionKey = (match: SportMatch, quizId: string, questionId: string) => (match.sport === "football" ? questionId : `${match.sport}.${quizId}.${questionId}`);

/** The question in a few words, for a list or a pin. The quiz itself asks it in full. */
export function questionLabel(question: QuizQuestion, match: SportMatch, quizId: string): string {
  const key = questionKey(match, quizId, question.id);
  return sportLabels[key] ?? questionLabels[key]?.(match.home.name, match.away.name) ?? question.text;
}

export function shortAnswer(question: QuizQuestion, answer: number): string {
  const label = answerLabel(question, answer);
  return label === "True" ? "Yes" : label === "False" ? "No" : label.replace(/ - /g, " – ");
}
