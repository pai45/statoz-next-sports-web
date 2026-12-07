import { notFound } from "next/navigation";

import { F1TrackMapScreen } from "@/features/matches";
import { f1RaceReports } from "@/mocks/matches/details";

export function generateStaticParams() {
  return f1RaceReports.map((report) => ({ matchId: report.id }));
}

export default async function TrackMapPage({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  const report = f1RaceReports.find((candidate) => candidate.id === matchId);
  if (!report) notFound();
  return <F1TrackMapScreen report={report} />;
}
