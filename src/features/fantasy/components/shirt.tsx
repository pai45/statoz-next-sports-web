import { memo } from "react";

function inkOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#0b1020" : "#ffffff";
}

const torso = "M21 8.5Q32 16.5 43 8.5L48.4 11.4 48.6 56Q48.6 58.6 46 59 32 61.2 18 59 15.4 58.6 15.4 56L15.6 11.4Z";
const sleeves = "M21 8.5 10.8 13.4Q8.5 14.6 7.7 16.9L3.4 29.1Q3.1 30.3 4.3 30.8L12.7 33.8 17 24.5V10.6ZM43 8.5 53.2 13.4Q55.5 14.6 56.3 16.9L60.6 29.1Q60.9 30.3 59.7 30.8L51.3 33.8 47 24.5V10.6Z";
const trims = "M20.8 8.6 23.6 7Q32 12.8 40.4 7L43.2 8.6Q32 18.4 20.8 8.6ZM4.7 25.5 14.6 29.3 12.7 33.8 4.3 30.8Q3.1 30.3 3.4 29.1ZM59.3 25.5 49.4 29.3 51.3 33.8 59.7 30.8Q60.9 30.3 60.6 29.1ZM15.4 54 Q32 57.4 48.6 54V56Q48.6 58.6 46 59 32 61.2 18 59 15.4 58.6 15.4 56Z";
const lit = "M21 8.5 24.6 10.8Q20 34 22.6 59.6L18 59Q15.4 58.6 15.4 56L15.6 11.4ZM10.8 13.4 21 8.5 17 13Q11 17 8 27L4.7 25.5 7.7 16.9Q8.5 14.6 10.8 13.4Z";
const shaded = "M39.6 11.2 43 8.5 53.2 13.4Q55.5 14.6 56.3 16.9L60.6 29.1Q60.9 30.3 59.7 30.8L51.3 33.8 48.5 27.6 48.6 56Q48.6 58.6 46 59L38.6 60Q45 34 39.6 11.2Z";
const seams = "M17 24.5 15.5 13M47 24.5 48.5 13";

/**
 * A club shirt with the player's number: the quickest way to tell two teams
 * apart. Light and shade are flat shapes, so forty of these in a list stay cheap.
 */
export const Shirt = memo(function Shirt({ kit: [main, trim], number, className }: { kit: [string, string]; number?: string; className?: string }) {
  return <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <path d={sleeves} fill={main} stroke="rgb(255 255 255 / .38)" strokeWidth="1" />
    <path d={torso} fill={main} stroke="rgb(255 255 255 / .38)" strokeWidth="1" />
    <path d={trims} fill={trim} />
    <path d={shaded} fill="#050a18" opacity=".2" />
    <path d={lit} fill="#fff" opacity=".17" />
    <path d={seams} fill="none" stroke="#050a18" strokeOpacity=".3" strokeWidth="1.1" />
    {number ? <text x="32" y="43.5" textAnchor="middle" fill={inkOn(main)} fontSize="21" fontWeight="900">{number}</text> : null}
  </svg>;
});

/** The space a shirt will fill. */
export function EmptyShirt({ className }: { className?: string }) {
  return <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <path d="M21 8.5Q32 16.5 43 8.5L53.2 13.4Q55.5 14.6 56.3 16.9L60.6 29.1Q60.9 30.3 59.7 30.8L51.3 33.8 48.5 28 48.6 56Q48.6 58.6 46 59 32 61.2 18 59 15.4 58.6 15.4 56L15.5 28 12.7 33.8 4.3 30.8Q3.1 30.3 3.4 29.1L7.7 16.9Q8.5 14.6 10.8 13.4Z" />
    <path d="M32 27v18M23 36h18" />
  </svg>;
}
