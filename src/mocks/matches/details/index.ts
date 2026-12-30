import type { MatchDetailData, SportMatch } from "@/domain/matches";

import { basketballDetail } from "./basketball";
import { cricketDetail } from "./cricket";
import { footballDetail } from "./football";
import { motorsportDetail } from "./motorsport";
import { buildMatchDetail } from "./shared";
import { tennisDetail } from "./tennis";
import { f1RaceReports, f1ScoreboardFor } from "./f1";
import { applyEspnPack } from "./espn";

const detailBySport = { football: footballDetail, cricket: cricketDetail, basketball: basketballDetail, tennis: tennisDetail, motorsport: motorsportDetail };
export function matchDetailFor(match: SportMatch): MatchDetailData {
  const detail = buildMatchDetail(match, detailBySport[match.sport]);
  applyEspnPack(match, detail.scoreboard);
  const race = f1RaceReports.find((report) => report.id === match.id);
  if (race) {
    detail.scoreboard.race = race;
    Object.assign(detail.scoreboard, f1ScoreboardFor(race));
  }
  return detail;
}

export { belgianGpReport, italianGpReport, qatarGpReport, abuDhabiGpReport, bahrainGp2027Report, dutchGpReport, f1RaceReports } from "./f1";
