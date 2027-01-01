import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TalkScreen } from "@/features/profile/components/talk-screen";
import { topicFor, topics } from "@/features/profile/data/topics";

export const metadata: Metadata = { title: "Talk to us | StatOz" };

export function generateStaticParams() {
  return topics.map(({ id }) => ({ channel: id }));
}

/** The same page with what it is about already chosen. */
export default async function TalkAboutPage({ params }: PageProps<"/profile/talk-to-statoz/[channel]">) {
  const { channel } = await params;
  if (!topicFor(channel)) notFound();
  return <TalkScreen topic={channel} />;
}
