import type { ModeGuide } from "../types";
import { quizGuides } from "./quiz-guides";

/**
 * The guides, in hub order: predictions, picks and fantasy first, then the QUIZ
 * tab's games. Copy is the app's, verbatim — this is reference material, and a guide
 * that paraphrases the rules is a guide that drifts from them.
 *
 * The app's `Cyber.red` (#e31f26) opens only once, on the bingo lives counter.
 * It is a second danger red for one stat cell, so it resolves here to the
 * danger token the palette already carries.
 */
export const guides: ModeGuide[] = [
  // ── Predict ────────────────────────────────────────────────────────────────
  {
    id: "predict",
    title: "PREDICT",
    tagline: "Answer the match quiz, earn XP",
    subtitle: "// MATCH QUIZ · XP ONLY",
    purpose:
      "Study a real fixture, answer a short quiz before kickoff, and earn XP when the match settles.",
    icon: "quiz",
    accent: "cyan",
    stats: [
      { icon: "style", label: "ONE AT A TIME", sub: "question per page", accent: "cyan" },
      { icon: "bolt", label: "BOOSTERS", sub: "2× and 1.5×", accent: "orange" },
      { icon: "military_tech", label: "XP ONLY", sub: "never coins", accent: "violet" },
    ],
    steps: [
      {
        title: "Open Matches",
        body: "Fixtures are grouped by league. Tap a predictable upcoming match to start its quiz.",
      },
      {
        title: "Answer the quiz",
        body: "One question at a time, an exact score or a choice. Tap an answer and the next question opens by itself.",
      },
      {
        title: "Boost your best calls",
        body: "A 2× and a 1.5× booster are placed for you. To move one, tap it and then tap another answer, any time before kickoff.",
      },
      {
        title: "Lock at kickoff",
        body: "Answers stay editable until the match starts. Then they lock by themselves.",
      },
      {
        title: "Reveal the results",
        body: "When the match finishes, open your quiz and the answers reveal themselves one by one. Correct answers earn XP.",
      },
    ],
    facts: [
      {
        icon: "military_tech",
        label: "XP, never coins",
        body: "Predictions only ever pay XP into your shared level track.",
      },
      {
        icon: "edit",
        label: "Edit until kickoff",
        body: "Re-open a prediction any time before the match starts to change answers.",
      },
      {
        icon: "history",
        label: "Review, not replay",
        body: "A match you already predicted opens on your card, not a fresh quiz.",
      },
    ],
  },

  // ── Pick ───────────────────────────────────────────────────────────────────
  {
    id: "pick",
    title: "PICK",
    tagline: "Back a side with your coins",
    subtitle: "// EVERY SPORT · OZ COINS",
    purpose:
      "Choose a side, put Oz Coins on it, and collect your winnings when it comes in.",
    icon: "show_chart",
    accent: "lime",
    stats: [
      { icon: "tune", label: "FILTERS", sub: "league + order", accent: "lime" },
      { icon: "sell", label: "CHANCE", sub: "sets the price", accent: "cyan" },
      { icon: "paid", label: "100 OZ", sub: "a winning step", accent: "gold" },
    ],
    steps: [
      {
        title: "Find a pick",
        body: "Switch between All, Matches, Events and Futures, or use the filters to see one league.",
      },
      {
        title: "Read the ticket",
        body: "Every side shows its chance. A side at 41% costs 41 Oz a step, and each step pays 100 if it wins.",
      },
      {
        title: "Tap a side",
        body: "Its ticket opens with one step ready and shows what you can win.",
      },
      {
        title: "Set your stake",
        body: "Go up a step at a time, or tap ×5, ×10 or Max. It never goes over what you have. Then confirm.",
      },
      {
        title: "Collect",
        body: "When the result is in, tap Claim, or reveal them all on All Picks. If a pick is called off, your coins come back.",
      },
    ],
    facts: [
      {
        icon: "sports_soccer",
        label: "Matches",
        body: "Pick the result of a live or upcoming match.",
      },
      {
        icon: "quiz",
        label: "Events",
        body: "One question about a match, like both teams to score.",
      },
      {
        icon: "trending_up",
        label: "Futures",
        body: "Who wins a season or a tournament, with several names to choose from.",
      },
    ],
  },

  // ── Fantasy ────────────────────────────────────────────────────────────────
  {
    id: "fantasy",
    title: "FANTASY",
    tagline: "Pick an XI, score real match points",
    subtitle: "// FOOTBALL · OZ COINS",
    purpose:
      "Build a team of 11 from the players in one football match, then climb the table on what they do in it.",
    icon: "groups",
    accent: "cyan",
    stats: [
      { icon: "groups", label: "11 PLAYERS", sub: "7 max per team", accent: "cyan" },
      { icon: "sell", label: "100 CREDITS", sub: "to spend", accent: "lime" },
      { icon: "paid", label: "50 OZ", sub: "to enter", accent: "gold" },
    ],
    steps: [
      {
        title: "Open a football match",
        body: "Fantasy is on the Play tab of upcoming matches once both teams are announced.",
      },
      {
        title: "Fill the pitch",
        body: "Choose a formation, then tap each spot to pick a player. Auto-fill completes the rest for you.",
      },
      {
        title: "Name your leaders",
        body: "Your captain scores 2× and your vice-captain 1.5×.",
      },
      {
        title: "Enter before kick-off",
        body: "Entry costs 50 Oz once per match. Changing your team afterwards is free until it starts.",
      },
      {
        title: "See your points",
        body: "At full time every player gets their points and the table is final. Tap any team or player to see why.",
      },
    ],
    facts: [
      {
        icon: "paid",
        label: "Prizes",
        body: "1st wins 500 Oz, 2nd 300 and 3rd 200. Everyone earns XP equal to their points.",
      },
      {
        icon: "emoji_events",
        label: "Season boards",
        body: "Points from every match add up on the FANTASY leaderboards, weekly and by season.",
      },
      {
        icon: "history",
        label: "On the bench",
        body: "A player who never comes on scores 0.",
      },
    ],
  },

  ...quizGuides,

  // ── Bingo Grid ─────────────────────────────────────────────────────────────
  {
    id: "football-bingo",
    title: "BINGO GRID",
    tagline: "Match the player to the intersecting clubs",
    subtitle: "// DAILY 3X3 GRID",
    purpose:
      "Test your football knowledge by matching the active player to the correct intersecting clubs. Complete the daily 3x3 grid without running out of lives.",
    icon: "grid_on",
    accent: "orange",
    stats: [
      { icon: "grid_view", label: "9 CELLS", sub: "3x3 daily puzzle", accent: "orange" },
      { icon: "favorite", label: "5 LIVES", sub: "don't tap wrong", accent: "danger" },
      { icon: "timer", label: "DAILY", sub: "new grid tomorrow", accent: "cyan" },
    ],
    steps: [
      {
        title: "Read the player",
        body: "The prompt beside the grid names a player. Find a cell that fits them.",
      },
      {
        title: "Match the criteria",
        body: "Look at the row and column clubs. The active player must have played senior football for both. Correct picks unlock their route.",
      },
      {
        title: "Tap to place",
        body: "Tap a cell where both clubs fit. A correct guess locks the player in and gives you the next one.",
      },
      {
        title: "Watch your lives",
        body: "You start with 5 lifelines. A wrong guess burns a life and shows a red error. If a player fits but is needed in another cell, you lose nothing.",
      },
      {
        title: "Buy a lifeline",
        body: "Run out of lives? Buy a lifeline for 25 Oz to keep playing.",
      },
      {
        title: "Complete the grid",
        body: "Fill all 9 cells to finish the daily puzzle. Archives are view-only.",
      },
    ],
    facts: [
      { icon: "timer", label: "Daily Refresh", body: "A new grid unlocks every day." },
      { icon: "paid", label: "Lifeline cost", body: "25 Oz to revive." },
      {
        icon: "history",
        label: "Archive mode",
        body: "Past grids can be viewed but not played.",
      },
    ],
  },
];

/** The guide for a mode, or `undefined` when the slug names no mode. */
export function guideFor(mode: string): ModeGuide | undefined {
  return guides.find((guide) => guide.id === mode);
}
