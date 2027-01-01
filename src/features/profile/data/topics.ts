import type { GlyphName } from "@statoz/design-system/web";

/** What somebody can write to us about. The ids are in addresses, so they stay. */
export const topics: readonly { id: "bug" | "mismatch" | "coins" | "feature" | "shoutout"; label: string; icon: GlyphName; /** In the empty box. */ ask: string }[] = [
  { id: "bug", label: "Something broke", icon: "bug_report", ask: "What did you do, and what happened?" },
  { id: "mismatch", label: "A wrong score", icon: "sports_soccer", ask: "Which match, and what should it say?" },
  { id: "coins", label: "My coins", icon: "paid", ask: "Which coins, and when?" },
  { id: "feature", label: "An idea", icon: "lightbulb", ask: "What would you like StatOz to do?" },
  { id: "shoutout", label: "Something else", icon: "auto_awesome", ask: "What would you like to tell us?" },
];
export type Topic = (typeof topics)[number];
export const topicFor = (id: string): Topic | undefined => topics.find((topic) => topic.id === id);

export const supportAddress = "support@statoz.in";

/** The email as it opens in their own app, with what we need to help. */
export function supportMail({ label }: Topic, words: string, facts: readonly string[]) {
  const subject = `${label} on StatOz`, body = [words.trim(), "", "--", ...facts].join("\n");
  return { subject, body, href: `mailto:${supportAddress}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
}
