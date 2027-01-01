import { publicAsset } from "@/shared/config";

/** Coins leave a pile and land in the purse at the top of the page, which jumps as they arrive. */
export function flyCoinsToPurse(from: Element | null): void {
  const purse = document.querySelector("[data-purse]");
  if (!from || !purse || typeof purse.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const start = from.getBoundingClientRect();
  const end = purse.getBoundingClientRect();
  const size = 26;
  const count = 9;
  for (let index = 0; index < count; index++) {
    // Each its own way out of the pile, so they never travel as a row.
    const outX = Math.sin(index * 2.4) * start.width * 0.42;
    const outY = -24 - ((index * 37) % 46);
    const x = start.left + start.width / 2 - size / 2;
    const y = start.top + start.height / 2 - size / 2;
    const coin = document.createElement("img");
    coin.src = publicAsset("/assets/icons/oz_coins.svg");
    coin.alt = "";
    coin.setAttribute("aria-hidden", "true");
    Object.assign(coin.style, { position: "fixed", zIndex: "60", left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px`, pointerEvents: "none" });
    document.body.append(coin);
    const toX = end.left + 18 - x - size / 2;
    const toY = end.top + end.height / 2 - y - size / 2;
    coin.animate(
      [
        { transform: "scale(.4)", opacity: 0, easing: "cubic-bezier(.2, .8, .4, 1)" },
        { transform: `translate(${outX}px, ${outY}px) scale(1.15) rotate(${outX}deg)`, opacity: 1, offset: 0.32, easing: "cubic-bezier(.6, 0, .8, .5)" },
        { transform: `translate(${toX}px, ${toY}px) scale(.62)`, opacity: 1 },
      ],
      { duration: 820 + index * 34, delay: index * 42, fill: "both" },
    ).finished.finally(() => coin.remove());
  }
  purse.animate([{ scale: 1 }, { scale: 1.14 }, { scale: 1 }], { duration: 260, delay: 900, iterations: 2, easing: "ease-out" });
}
