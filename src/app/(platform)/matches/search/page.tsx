import { Suspense } from "react";
import { MatchSearchScreen } from "@/features/matches";

export default function MatchSearchPage() {
  return <Suspense fallback={null}><MatchSearchScreen /></Suspense>;
}
