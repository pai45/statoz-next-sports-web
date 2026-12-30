"use client";

import { MatchPage, type MatchPageProps, type SportParts } from "../match-page";
import { FootballHeader } from "./header";
import { MatchTab } from "./match-tab";
import { StatsTab } from "./stats-tab";

const parts: SportParts = { Header: FootballHeader, MatchTab, StatsTab };

export const FootballMatchPage = (props: MatchPageProps) => <MatchPage {...props} parts={parts} />;
