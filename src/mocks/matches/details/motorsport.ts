import type { DetailConfig } from "./shared";
/** A race's figures come from its report; one without a report shows none rather than made-up ones. */
export const motorsportDetail: DetailConfig = {
  lineup: { formation: "", roles: [] },
  statLabels: [], motorsport: true,
  scoreRows: () => [],
};
