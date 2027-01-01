import type { EconomyTransaction } from "@/features/economy";

/*
 * What a coin entry says. The stores write short codes ("PICK STAKE"); here
 * they become a name, what it was, and the page it belongs to.
 */
export type CoinKind = "pick" | "contest" | "fantasy" | "shop" | "pack" | "streak" | "friend" | "level" | "gift" | "quiz" | "other";
export type CoinWords = { kind: CoinKind; title: string; note?: string; /** Where its key leads, and what that says. */ href: string; go: string; /** What was bought. */ item?: { kind: "avatar" | "frame" | "banner"; id: string } };

const sentence = (text: string) => { const low = text.trim().toLowerCase(); return low.charAt(0).toUpperCase() + low.slice(1); };
const toShop = { href: "/shop", go: "Go to the Shop" }, toStreak = { href: "/streaks", go: "See your streak" }, toPicks = { href: "/profile/history/pick", go: "See your picks" }, toFantasy = { href: "/", go: "See the matches" }, toQuiz = { href: "/quiz", go: "Play a quiz" };
/** The name of a pick, which the store keeps as the question it was. */
const asked = (text = "") => text.replace(/\?$/, "") || "Your pick";
/** "Finished #2". */
const placed = (text = "") => { const place = Number(/#(\d+)/.exec(text)?.[1]); return place ? `You came ${place === 1 ? "first" : place === 2 ? "second" : place === 3 ? "third" : `number ${place}`}` : undefined; };
const versus = (text = "") => text.replace(/\bvs\.?\b/i, "v");

export function coinWords({ id, title, subtitle }: Pick<EconomyTransaction, "id" | "title" | "subtitle">): CoinWords {
  switch (title) {
    case "OPENING BALANCE": return { kind: "gift", title: "Welcome to StatOz", note: "When you joined", ...toShop };
    case "PICK STAKE": return { kind: "pick", title: asked(subtitle?.split(" · ")[0]), note: "Your pick", ...toPicks };
    case "PICK WON": return { kind: "pick", title: asked(subtitle), note: "Pick won", ...toPicks };
    case "PICK REFUND": return { kind: "pick", title: asked(subtitle), note: "Called off, coins back", ...toPicks };
    case "PICKS CLAIMED": return { kind: "pick", title: "Picks won", note: subtitle ? sentence(subtitle.replace(" settled", "")) : undefined, ...toPicks };
    case "SCORELINE QUIZ ENTRY": return { kind: "contest", title: versus(subtitle) || "Score contest", note: "Contest entry", href: "/profile/history/predict", go: "See your predictions" };
    case "SCORELINE QUIZ PRIZE": return { kind: "contest", title: "Contest prize", note: placed(subtitle), href: "/profile/history/predict", go: "See your predictions" };
    case "FANTASY ENTRY": return { kind: "fantasy", title: versus(subtitle) || "Fantasy team", note: "Fantasy entry", ...toFantasy };
    case "FANTASY PRIZE": return { kind: "fantasy", title: "Fantasy prize", note: placed(subtitle), ...toFantasy };
    case "STREAK MILESTONE": { const days = parseInt(subtitle ?? "", 10); return { kind: "streak", title: days ? `${days} days in a row` : "Streak reward", note: "Streak reward", ...toStreak }; }
    case "STREAK REWARD": case "STREAK CARD REFUND": return { kind: "streak", title: "Streak reward", ...toStreak };
    case "FRIEND JOINED": return { kind: "friend", title: subtitle ? `${subtitle} joined` : "A friend joined", note: "With your link", href: "/friends", go: "See your friends" };
    case "LEVEL REWARD": return { kind: "level", title: subtitle ?? "New level", note: "Level reward", href: "/profile/xp", go: "See your levels" };
    case "SHOP PURCHASE": case "DEMO PURCHASE": {
      const [, kind, item] = /^purchase-(avatar|frame|banner)-(.+)-\d+$/.exec(id) ?? [];
      return { kind: "shop", title: subtitle ?? "From the Shop", note: "From the Shop", item: item ? { kind: kind as "avatar" | "frame" | "banner", id: item } : undefined, href: "/profile/look", go: "See your look" };
    }
    case "DEMO COIN TOP-UP": return { kind: "pack", title: subtitle ? `${sentence(subtitle)} coin pack` : "Coin pack", note: "From the Shop", href: "/shop?tab=coins", go: "See coin packs" };
    case "BINGO LIFELINE": return { kind: "quiz", title: "One more life", note: "Bingo", ...toQuiz };
  }
  if (/HINT|ATTEMPT/.test(title)) return { kind: "quiz", title: /HINT/.test(title) ? "A hint" : "One more guess", note: "Guess the Player", ...toQuiz };
  if (/QUIZ/.test(title)) return { kind: "quiz", title: sentence(title), note: subtitle ? sentence(subtitle) : undefined, ...toQuiz };
  return { kind: "other", title: sentence(title), note: subtitle ? sentence(subtitle) : undefined, ...toShop };
}
