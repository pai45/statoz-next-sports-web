import type { ReactNode } from "react";

import type { ShopSlot } from "../lib/shop-catalog";

/*
 * What the Shop has, drawn like the sport icons beside which they stand in
 * the same bar on other pages: a thin line, cut corners and one solid part.
 */
const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeMiterlimit: 2 } as const;

const drawings: Record<ShopSlot, ReactNode> = {
  // The price tag of the day's deal.
  today: <><path {...line} d="M4.500 4.500h11.700L28 16.300 16.300 28 4.500 16.200z" /><path d="M9.700 7.800h2.400l1.700 1.700v2.400l-1.700 1.700H9.700L8 11.900V9.500z" /></>,
  avatar: <><path {...line} d="M13.500 3.500h5l3.500 3.500v5l-3.500 3.500h-5L10 12V7zM4.500 28v-4.500l5-4h13l5 4V28z" /><path d="M12 19.500h8l-4 5z" /></>,
  frame: <><path {...line} d="M10.800 3.500h10.400l7.300 7.300v10.400l-7.300 7.300H10.800l-7.300-7.300V10.800z" /><path {...line} d="M13 9h6l4 4v6l-4 4h-6l-4-4v-6z" /><path d="M10.800 3.500h10.400L19 9h-6zM10.800 28.500h10.400L19 23h-6z" /></>,
  banner: <><path {...line} d="M3.500 4.500h25M7.500 4.500V28l8.500-5.500 8.500 5.500V4.500" /><path d="M17.200 8.500H21l-5.700 10h-3.800z" /></>,
  // Our own coin (icons/coin.svg), the one in the purse.
  coins: <g transform="translate(4.200 4.300) scale(1.170)"><path d="M13.240 8.930 11.110 6.800H8.980L6.840 8.930v2.140l2.140 2.130h2.130l2.130-2.130z" /><path d="M15.880 0c.75 0 1.420.190 2.030.560.630.370 1.140.870 1.510 1.510.39.610.58 1.300.58 2.070 0 0 .06 5.570.06 8.870h-5.390l-.04-7.660H5.360l.04 7.660H0V4.140C0 3.380.160 2.680.540 2.070.910 1.430 1.410.930 2.040.560 2.670.190 3.350 0 4.090 0z" /><path d="M20.040 14.610v.05c0 .960-.19 1.850-.58 2.670-.37.820-.87 1.470-1.500 1.950-.61.480-1.290.720-2.030.720H4.140c-.74 0-1.430-.24-2.060-.72-.63-.48-1.130-1.130-1.500-1.950-.37-.82-.54-1.690-.54-2.650v-.07z" /></g>,
};

export const ShopSlotIcon = ({ slot }: { slot: ShopSlot }) => <svg width="22" height="22" viewBox="0 0 32 32" fill="currentColor" aria-hidden>{drawings[slot]}</svg>;
