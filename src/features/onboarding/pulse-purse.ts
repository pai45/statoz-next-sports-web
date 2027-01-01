/** The coins have just flown to the corner of the screen. When the next page has a purse there, it takes them in. */
export function pulsePurse(): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const since = performance.now();
  const look = () => {
    const purse = document.querySelector("[data-purse]");
    if (purse) purse.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 260, iterations: 2, easing: "ease-out" });
    else if (performance.now() - since < 2500) window.setTimeout(look, 60);
  };
  look();
}
