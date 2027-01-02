import type { QuizQuestion } from "./quiz";

/**
 * How a quiz answer is marked, in any sport.
 *
 * A sport lists its match as moments, in order, and says for each question what
 * the answer would be if the match stopped there and whether that can still
 * change. One set of rules then does two jobs: it settles a finished match, and
 * it follows a live one. A question whose facts are missing has no answer, and
 * the quiz voids it.
 */

export type Side = "home" | "away";
export type Pair = Record<Side, number>;

/** What every sport's moment has: the event it stands after, and whether the match is over by then. */
export type BaseMoment = { stamp?: string; over: boolean };

export type Rule<Moment extends BaseMoment> = {
  /** The answer if the match stopped here, or null when the facts are missing. */
  stands: (moment: Moment) => number | null;
  /** True once that answer can no longer change. */
  fixed: (moment: Moment) => boolean;
  /** False once this answer can no longer come true. */
  open?: (moment: Moment, answer: number) => boolean;
  /** Whether an answer is right against the one that stands. Without it, only the same answer is. */
  right?: (stands: number, answer: number) => boolean;
};

/**
 * Where one answer stands.
 *
 * right and wrong are final. on and off say whether it would be right if the
 * match stopped now. unknown means the facts to tell are not there.
 */
export type AnswerMark = "right" | "wrong" | "on" | "off" | "unknown";
/** `at` is the event that decided it, as the sport writes its moments: "67'", "Q3 4:18", "2:15.3", "FT". */
export type AnswerTrack = { mark: AnswerMark; at?: string };

/** One match, ready to mark its quizzes. */
export type QuizMarker = {
  /** The right answer once the match is over, or null when the facts to mark it are missing. */
  answer: (quizId: string, question: QuizQuestion) => number | null;
  track: (quizId: string, question: QuizQuestion, answer: number) => AnswerTrack;
};

export function markerFrom<Moment extends BaseMoment>(moments: Moment[], ruleFor: (quizId: string, question: QuizQuestion) => Rule<Moment> | undefined): QuizMarker {
  const last = moments[moments.length - 1];
  return {
    answer: (quizId, question) => (last ? ruleFor(quizId, question)?.stands(last) ?? null : null),
    track: (quizId, question, answer) => {
      const rule = ruleFor(quizId, question);
      const standing = last && rule?.stands(last);
      if (!rule || standing == null) return { mark: "unknown" };
      const right = (stands: number) => rule.right?.(stands, answer) ?? stands === answer;
      for (const moment of moments) {
        const stands = rule.stands(moment);
        if (stands == null) continue;
        if (rule.fixed(moment)) return { mark: right(stands) ? "right" : "wrong", at: moment.stamp };
        if (rule.open && !rule.open(moment, answer)) return { mark: "wrong", at: moment.stamp };
      }
      return { mark: right(standing) ? "on" : "off" };
    },
  };
}

/* ---- Rules every sport builds on ---------------------------------------------- */

export const sum = (pair: Pair | undefined) => (pair ? pair.home + pair.away : null);
export const leader = (score: Pair): Side | null => (score.home > score.away ? "home" : score.home < score.away ? "away" : null);
/** Yes/No and True/False questions both answer 0 for yes. */
export const yes = (value: boolean) => (value ? 0 : 1);

type Total<Moment> = (moment: Moment) => number | null;

/** Totals only go up, so each option is a range that can be passed but never come back. */
export function ranged<Moment extends BaseMoment>(value: Total<Moment>, ranges: Array<[from: number, to: number]>): Rule<Moment> {
  const stands = (moment: Moment) => {
    const total = value(moment);
    if (total == null) return null;
    const at = ranges.findIndex(([from, to]) => total >= from && total <= to);
    return at < 0 ? null : at;
  };
  return {
    stands,
    fixed: (moment) => { const at = stands(moment); return moment.over || (at != null && ranges[at][1] === Infinity); },
    open: (moment, answer) => { const total = value(moment); return total == null || total <= (ranges[answer]?.[1] ?? -1); },
  };
}
export const bandsTo = (tops: number[]) => [...tops, Infinity].map((top, index): [number, number] => [index === 0 ? 0 : tops[index - 1] + 1, top]);
export const buckets = <Moment extends BaseMoment>(value: Total<Moment>, tops: number[]) => ranged(value, bandsTo(tops));
export const atLeast = <Moment extends BaseMoment>(value: Total<Moment>, target: number) => ranged(value, [[target, Infinity], [0, target - 1]]);
export const none = <Moment extends BaseMoment>(value: Total<Moment>) => ranged(value, [[0, 0], [1, Infinity]]);
export const atTheEnd = <Moment extends BaseMoment>(stands: Rule<Moment>["stands"]): Rule<Moment> => ({ stands, fixed: (moment) => moment.over });
