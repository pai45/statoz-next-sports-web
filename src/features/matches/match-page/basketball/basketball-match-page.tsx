"use client";

import { sideColors } from "../colors";
import { MatchPage, type MatchPageProps, type SportParts } from "../match-page";
import { BasketballHeader } from "./header";
import { MatchTab } from "./match-tab";
import { StatsTab } from "./stats-tab";

const parts: SportParts = { Header: BasketballHeader, MatchTab, StatsTab, colors: sideColors };

export const BasketballMatchPage = (props: MatchPageProps) => <MatchPage {...props} parts={parts} />;
