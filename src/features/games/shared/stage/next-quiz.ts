/**
 * The game to go on to: one already begun, else the next in the day's order
 * that is not done, going round from this one. Knowledge Arena is last in every
 * sport and has no "done", so there is always somewhere to go. Null only when
 * this is the sport's one game.
 */
export function nextQuiz<Id extends string>(quizzes: readonly Id[], current: Id, stateOf: (id: Id) => "new" | "in-progress" | "done"): Id | null {
  const at = quizzes.indexOf(current);
  const last = quizzes.at(-1);
  const round = [...quizzes.slice(at + 1), ...quizzes.slice(0, Math.max(at, 0))].filter((id) => id !== current && stateOf(id) !== "done");
  const dailies = round.filter((id) => id !== last);
  return dailies.find((id) => stateOf(id) === "in-progress") ?? dailies[0] ?? round[0] ?? null;
}
