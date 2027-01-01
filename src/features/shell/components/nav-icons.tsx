import type { ReactNode } from "react";

/*
 * The bars' own icons, cut like everything else in StatOz: a face, a side in
 * shadow and one bright mark. `--face`, `--side` and `--mark` come from where
 * they stand, so one drawing serves the lit tab and the ones in steel.
 */
const face = { fill: "var(--face)" }, side = { fill: "var(--side)" }, mark = { fill: "var(--mark)" };
const Icon = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 28 28" aria-hidden="true">{children}</svg>;

/** A scoreboard. All the sports are under Matches, so it is no ball. */
export const MatchesIcon = () => (
  <Icon>
    <path style={side} d="M8 19h3v6H8zM17 19h3v6h-3z" />
    <path style={face} d="M5 3h20.5v14.5L23 20H2.500V5.500z" />
    <path style={side} d="M5 6.200h7.900v10.400H5zM15.100 6.200H23v10.400h-7.900z" />
    <path style={mark} fillRule="evenodd" d="M8.300 8.200h2v6.400h-2zM16.900 8.200h4.300v6.400h-4.300zm1.800 1.700v3h.7v-3z" />
  </Icon>
);

/** The question cards of the quizzes. */
export const QuizIcon = () => (
  <Icon>
    <path style={side} d="M7.500 3.500 23.800 1.200l2.500 17.400-2.300 1.700z" />
    <path style={face} d="M4.500 6H21l1.500 1.500V24L20 26.500H2V8.500z" />
    <path style={mark} d="M12.200 9.200c2.900 0 4.900 1.500 4.900 4 0 1.800-1 2.800-2.200 3.600-.9.600-1.200 1-1.200 1.900h-3c0-1.900.6-2.900 1.900-3.800 1-.7 1.400-1 1.400-1.700 0-.8-.7-1.300-1.800-1.300-1.200 0-2.100.5-3 1.400l-1.600-2c1.100-1.300 2.700-2.100 4.600-2.100zm-1.600 11h3.200v3h-3.200z" />
  </Icon>
);

/** A bag with our mark on it. */
export const ShopIcon = () => (
  <Icon>
    <path style={side} d="M8.300 9V7.700C8.300 4.500 10.700 2 14 2s5.700 2.500 5.700 5.700V9h-2.500V7.700c0-1.900-1.300-3.200-3.200-3.200s-3.200 1.300-3.200 3.200V9z" />
    <path style={face} d="M4.500 8h19l1.700 15.800-2.400 2.700H2.800z" />
    <path style={side} d="M2.980 21.500h21.960l.26 2.300-2.400 2.700H2.800z" />
    <path style={mark} d="M9 11.500h10v7h-2.500V14h-5v4.500H9z" />
  </Icon>
);

export const LeaderboardIcon = () => (
  <Icon>
    <path style={side} d="M7 5H2v3.500C2 12 4.300 14.300 8 14.500l.6-2.600c-2.400-.2-4-1.500-4-3.400V7.600H7zM21 5h5v3.500c0 3.500-2.300 5.800-6 6l-.6-2.600c2.400-.2 4-1.500 4-3.400V7.600H21z" />
    <path style={face} d="M6.500 2.500h15V11c0 4-2.300 7-5.500 8v2.500h4.500L22 26H6l1.500-4.500H12V19c-3.200-1-5.500-4-5.500-8z" />
    <path style={mark} d="m14 5.300 1.400 2.900 3.100.4-2.300 2.200.6 3.100-2.800-1.500-2.800 1.500.6-3.100-2.300-2.200 3.100-.4z" />
    <path style={side} d="M7.500 21.500h13L22 26H6z" />
  </Icon>
);

export const StreakIcon = () => (
  <Icon>
    <path style={side} d="M15.500 1.500c.6 4.600 8.500 7.500 8.500 14.900 0 5.700-4.300 10.100-10 10.100S4 22.300 4 16.600c0-4 2.300-6.700 4.600-9 .3 2 1 3.200 2.200 4C10.700 7.600 12.300 4 15.500 1.500z" />
    <path style={face} d="M14.300 11.200c.4 3 4.500 4.500 4.500 8.700 0 3.200-2.100 5.400-4.800 5.400s-4.800-2.100-4.800-5.100c0-2.200 1.100-3.700 2.300-4.900.3 1 .7 1.600 1.300 2 .1-2.300.4-4.400 1.500-6.100z" />
    <path style={mark} d="M14 18.800c.9 1.300 2 2.100 2 3.700 0 1.300-.8 2.200-2 2.200s-2-.9-2-2.200c0-1.600 1.100-2.400 2-3.700z" />
  </Icon>
);
