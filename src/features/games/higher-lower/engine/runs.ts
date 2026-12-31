/** Right calls in a row, counting back from the last one made. */
export function runAt(calls: readonly boolean[]): number {
  return calls.length - 1 - calls.lastIndexOf(false);
}

/** The most right calls in a row. */
export function longestRun(calls: readonly boolean[]): number {
  let run = 0;
  let best = 0;
  for (const right of calls) {
    run = right ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
