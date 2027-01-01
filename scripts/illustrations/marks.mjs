/** StatOz's own marks, for the drawings that carry them. */
import { d, fill, range } from "./kit.mjs";

/** The logo as it is drawn (output/logo/statoz-logo-flat.svg), around its own middle and 2 wide. */
export const mark = (() => {
  const place = (body) => `<g transform="scale(.0031) translate(-599.500 -601)">${body}</g>`;
  const light = "M408 281C341 281 278.500 337 278.500 411V665H451L450 420H747L748 665H920L918.500 411C918.500 347 862 281 788 281ZM565 499H634L702 567V603L634 671H565L497 603V567ZM282 749C290 827 349 889 409 889H790C852 889 909 822 918 749Z";
  const dark = "M450 420H747V452H450ZM278.500 665H451V697H278.500ZM748 665H920V697H748ZM497 603L565 671H634L702 603V635L634 703H565L497 635ZM280 749C278 847 342 921 409 921H790C861 921 921 838 920 749C909 822 852 889 790 889H409C349 889 290 827 282 749Z";
  return (front, under) => place(fill(light, front) + fill(dark, under));
})();
/** Our three slashes, 2 high around their own middle. */
export const slash = range(3).map((index) => d([[-2 + index * 1.2, 1], [-1.2 + index * 1.2, 1], [-0.4 + index * 1.2, -1], [-1.2 + index * 1.2, -1]].map(([x, y]) => [x * 10, y * 10]), true)).join("");
