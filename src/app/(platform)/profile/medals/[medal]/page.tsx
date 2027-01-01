import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MedalScreen } from "@/features/profile/components/medal-screen";
import { medalById, medals } from "@/features/profile/data/medals";

export const dynamicParams = false;
export const generateStaticParams = () => medals.map(({ id }) => ({ medal: id }));

export async function generateMetadata({ params }: PageProps<"/profile/medals/[medal]">): Promise<Metadata> {
  const medal = medalById((await params).medal);
  return { title: `${medal?.name ?? "Medal"} | StatOz` };
}

export default async function MedalPage({ params }: PageProps<"/profile/medals/[medal]">) {
  const medal = medalById((await params).medal);
  if (!medal) notFound();
  return <MedalScreen id={medal.id} />;
}
