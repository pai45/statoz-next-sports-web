"use client";

import { sideColors } from "../colors";
import { MatchPage, type MatchPageProps, type SportParts } from "../match-page";
import { CricketHeader } from "./header";
import { CricketSlim } from "./innings";
import { MatchTab } from "./match-tab";
import { StatsTab } from "./stats-tab";

const parts: SportParts = { Header: CricketHeader, MatchTab, StatsTab, slim: CricketSlim, colors: sideColors };

export const CricketMatchPage = (props: MatchPageProps) => <MatchPage {...props} parts={parts} />;
