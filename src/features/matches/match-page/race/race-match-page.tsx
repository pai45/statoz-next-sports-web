"use client";

import { readableOnDark } from "../../components/football-momentum-chart";
import { MatchPage, type MatchPageProps, type PageColors, type SportParts, type TabProps } from "../match-page";
import { orderNow } from "./classification";
import { RaceHeader, RaceSlim } from "./header";
import { MatchTab } from "./match-tab";
import { StatsTab } from "./stats-tab";

/** The page wears the winner's colours, and those of the next team home. Before a car has run, the event's own. */
function raceColors({ match, scoreboard }: TabProps): PageColors {
  const cars = orderNow(match, scoreboard.race);
  const first = cars[0]?.color ?? match.home.color;
  const second = cars.find((car) => car.color !== first)?.color ?? first;
  const [home, away] = [readableOnDark(first), readableOnDark(second)];
  return { home, away, homeKit: home, awayKit: away };
}

const parts: SportParts = { Header: RaceHeader, MatchTab, StatsTab, matchLabel: "Race", slim: RaceSlim, colors: raceColors };

export const RaceMatchPage = (props: MatchPageProps) => <MatchPage {...props} parts={parts} />;
