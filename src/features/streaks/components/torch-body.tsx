import styles from "./torch-body.module.css";

/**
 * The torch, turned like a real one: every ring and panel is a slice of one
 * round body seen a little from above. 440 units are as wide as the fire is
 * tall. It comes in three sheets, because the fire stands between the first two:
 * the far side with the coals, the near side, and the light the fire throws on it.
 */

const tilt = 0.13;
const center = 220;
const tenth = (value: number) => Math.round(value * 10) / 10;

/** A point on the body: how far down, how wide there, and how far round from the front, in degrees. */
function point(down: number, radius: number, round: number): string {
  const angle = (round * Math.PI) / 180;
  return `${tenth(center + radius * Math.sin(angle))} ${tenth(down + tilt * radius * Math.cos(angle))}`;
}
const shape = (points: readonly string[]) => `M${points.join("L")}Z`;

type Ring = readonly [down: number, radius: number];

/** The band between two rings, from one angle to another. */
function band([topDown, topRadius]: Ring, [lowDown, lowRadius]: Ring, from = -90, to = 90, steps = 12): string {
  const angles = Array.from({ length: steps + 1 }, (_, index) => from + ((to - from) * index) / steps);
  return shape([...angles.map((round) => point(topDown, topRadius, round)), ...angles.reverse().map((round) => point(lowDown, lowRadius, round))]);
}

/** Down the bowl, from under the lip to the neck. */
const profile: readonly Ring[] = [[69, 151], [90, 142], [112, 119], [130, 87], [143, 56]];
/** Where the gold ribs run; between them lie the panels, brightest left of the front. */
const ribs = [-90, -61, -27, 27, 61, 90];
const panelTone = [
  ["#24335a", "#1c2949", "#151f3a", "#10182e"],
  ["#3d5387", "#31456f", "#253658", "#1a2744"],
  ["#2f4273", "#26365f", "#1d2a4b", "#152038"],
  ["#202e52", "#192543", "#131c35", "#0e1529"],
  ["#141d37", "#10182e", "#0c1325", "#090e1c"],
];
const panels = panelTone.flatMap((tones, side) => tones.map((tone, level) => ({ tone, path: band(profile[level], profile[level + 1], ribs[side], ribs[side + 1], 4) })));

/** A rib follows the bowl down and gets thinner towards the neck and towards the edge of what we see. */
function rib(round: number, from: number, to: number): string {
  const wide = 5.5 * Math.cos((round * Math.PI) / 180) + 2;
  const side = (share: number) => profile.map(([down, radius], level) => {
    const [x, y] = point(down, radius + 3, round).split(" ").map(Number);
    return `${tenth(x + share * wide * (1 - level * 0.13))} ${y}`;
  });
  return shape([...side(from), ...side(to).reverse()]);
}

/** A claw grows out of the lip, leans outwards and ends in a point. */
function claw(round: number, height: number) {
  const [x, y] = point(54, 178, round).split(" ").map(Number);
  const lean = Math.sin((round * Math.PI) / 180);
  const wide = 13 * Math.abs(Math.cos((round * Math.PI) / 180)) + 5;
  const tip = `${tenth(x + lean * 20)} ${tenth(y - height)}`;
  const waist = (share: number) => `${tenth(x + share * wide * 0.82 + lean * 13)} ${tenth(y - height * 0.52)}`;
  return {
    light: shape([tip, waist(-1), `${tenth(x - wide)} ${y - 8}`, `${tenth(x - wide * 0.62)} ${y + 10}`, `${tenth(x)} ${y + 17}`]),
    dark: shape([tip, waist(1), `${tenth(x + wide)} ${y - 8}`, `${tenth(x + wide * 0.62)} ${y + 10}`, `${tenth(x)} ${y + 17}`]),
    edge: `M${tip}L${waist(lean > 0 ? -1 : 1)}L${tenth(x + (lean > 0 ? -wide : wide))} ${y - 8}`,
  };
}
const nearClaws = [-61, -27, 27, 61].map((round) => claw(round, 52));
const farClaws = [-140, 180, 140].map((round) => claw(round, 40));

/** One turn of the grip: a band that dips to a point in front. */
function wrap(down: number, deep: number, from: number, to: number): string {
  const rounds = [from, from + (Math.min(to, 0) - from) / 2, Math.min(to, 0), ...(to > 0 ? [to / 2, to] : [])];
  const dip = (round: number) => 7 * (1 - Math.abs(round) / 90);
  const wide = (down - 160) * 0.17 + 36;
  return shape([...rounds.map((round) => point(down + dip(round), wide, round)), ...rounds.reverse().map((round) => point(down + deep + dip(round), wide + 1, round))]);
}

/** The StatOz slashes are cut right through the steel, so the fire shows in them. */
const slash = (x: number, y: number, height: number, wide: number) => shape([`${x + height * 0.42} ${y}`, `${x + height * 0.42 + wide} ${y}`, `${x + wide} ${y + height}`, `${x} ${y + height}`]);
const slashes = [-39, -13.5, 12].map((offset) => slash(center + offset, 98, 32, 14));
/** Small slits all round under the lip. */
const slits = Array.from({ length: 17 }, (_, index) => -80 + index * 10).map((round) => band([61.5, 158], [66, 156], round - 2.7, round + 2.7, 1));

const octagon = (x: number, y: number, size: number) => shape([[-1, -2.4], [1, -2.4], [2.4, -1], [2.4, 1], [1, 2.4], [-1, 2.4], [-2.4, 1], [-2.4, -1]].map(([dx, dy]) => `${tenth(x + (dx * size) / 2.4)} ${tenth(y + (dy * size) / 2.4)}`));

const coals = [
  { x: 96, y: 45, size: 19 }, { x: 128, y: 36, size: 23 }, { x: 166, y: 31, size: 25 }, { x: 208, y: 28, size: 27 }, { x: 250, y: 30, size: 25 }, { x: 290, y: 34, size: 24 }, { x: 330, y: 44, size: 20 },
  { x: 112, y: 51, size: 20 }, { x: 148, y: 50, size: 24 }, { x: 190, y: 50, size: 26 }, { x: 234, y: 50, size: 25 }, { x: 276, y: 51, size: 24 }, { x: 314, y: 52, size: 19 },
].map(({ x, y, size }, index) => {
  const turn = index * 1.9;
  const corner = (step: number) => {
    const reach = size * (0.86 + 0.2 * Math.sin(turn + step * 2.6));
    return [x + reach * Math.cos(step * 1.05 + turn), y + reach * 0.66 * Math.sin(step * 1.05 + turn)].map(tenth).join(" ");
  };
  const rim = [0, 1, 2, 3, 4, 5].map(corner);
  const heart = `${tenth(x + 3 * Math.sin(turn))} ${tenth(y - size * 0.14)}`;
  return { rim: shape(rim), light: shape([rim[3], rim[4], rim[5], heart]), crack: `M${rim[0]}L${heart}L${rim[2]}M${heart}L${rim[4]}` };
});

export function TorchFar() {
  return (
    <svg viewBox="0 0 440 214" className={styles.far} aria-hidden>
      {farClaws.map(({ light, dark }) => <g key={light}><path d={light} className={styles.deep} /><path d={dark} className={styles.shade} /></g>)}
      <ellipse cx={center} cy="40" rx="177" ry="23" className={styles.shade} />
      <ellipse cx={center} cy="39" rx="174" ry="21.5" className={styles.metal} />
      <ellipse cx={center} cy="40.5" rx="158" ry="19.5" fill="#0b0a12" />
      <g className={styles.coals}>
        {coals.map(({ rim, light }) => <g key={rim}><path d={rim} fill="#1b1720" /><path d={light} fill="#3a323e" /></g>)}
        <g className={styles.hot}>
          {coals.map(({ rim, light, crack }) => <g key={rim}><path d={light} fill="#d8430f" /><path d={crack} /></g>)}
        </g>
      </g>
    </svg>
  );
}

export function TorchNear() {
  return (
    <svg viewBox="0 0 440 214" className={styles.near} aria-hidden>
      {/* The foot it is bolted to the board with, and the grip. */}
      <path d={band([196, 66], [214, 78])} fill="#1a2645" />
      <path d={band([196, 66], [214, 78], -60, -8, 5)} fill="#33466f" />
      <path d={band([194, 67], [199, 67])} fill="#5d719c" />
      <path d={band([194, 67], [199, 67], 20, 90, 6)} fill="#2a3a60" />
      {[-46, 46].map((round) => <circle key={round} cx={tenth(center + 74 * Math.sin((round * Math.PI) / 180))} cy="213" r="3.4" fill="#8194bd" />)}
      <path d={band([160, 35], [196, 41])} fill="#121b33" />
      {[0, 1, 2].map((turn) => (
        <g key={turn}>
          <path d={wrap(163 + turn * 11.5, 7, -90, 90)} fill="#26355c" />
          <path d={wrap(163 + turn * 11.5, 7, -90, 0)} fill="#3a4d7d" />
          <path d={wrap(163 + turn * 11.5, 2, -70, 40)} fill="#7388b4" />
        </g>
      ))}

      {/* The bowl, panel by panel. */}
      {panels.map(({ tone, path }) => <path key={path} d={path} fill={tone} stroke={tone} strokeWidth=".6" />)}
      <path d={band([69, 151], [73, 150])} fill="#070b16" opacity=".6" />
      {([[-1, 1], [1, 1]] as const).map(([side]) => (
        <g key={side} fill="none" stroke="#6d82ad" strokeWidth="2" opacity={side < 0 ? 0.75 : 0.4}>
          <path d={`M${point(84, 146, side * 33)}L${point(84, 146, side * 55)}L${point(108, 126, side * 53)}L${point(120, 108, side * 44)}L${point(106, 128, side * 33)}Z`} />
        </g>
      ))}
      {[-33, 33].flatMap((round) => [round, round * 1.66]).map((round) => <circle key={round} cx={point(80, 149, round).split(" ")[0]} cy={point(80, 149, round).split(" ")[1]} r="2.6" fill="#8fa3cb" />)}
      <path d={shape([point(88, 143, -21), point(88, 143, 21), point(118, 109, 23), point(125, 98, 0), point(118, 109, -23)])} fill="#0b1122" />
      <path d={shape([point(88, 143, -21), point(88, 143, 21), point(90, 142, 21), point(90, 142, -21)])} fill="#060913" />
      {slashes.map((path) => <path key={path} d={path} fill="#2b1a1c" />)}
      {ribs.slice(1, -1).map((round) => (
        <g key={round}>
          <path d={rib(round, -1.25, 1.25)} fill="#0a1022" opacity=".55" />
          <path d={rib(round, -1, 1)} className={styles.metal} />
          <path d={rib(round, 0.15, 1)} className={styles.shade} />
          <path d={rib(round, -1, -0.45)} className={styles.shine} />
        </g>
      ))}

      {/* The collar, with the StatOz octagon set in it. */}
      <path d={band([141, 57], [146, 62])} className={styles.shade} />
      <path d={band([146, 62], [158, 60])} className={styles.metal} />
      <path d={band([146, 62], [158, 60], 22, 90, 6)} className={styles.shade} />
      <path d={band([146, 62], [149, 62], -90, 40, 8)} className={styles.shine} />
      <path d={band([158, 60], [165, 42])} className={styles.deep} />
      <path d={octagon(center, 160, 16)} className={styles.deep} />
      <path d={octagon(center, 159, 13.5)} className={styles.shine} />
      <path d={octagon(center, 159, 10.5)} fill="#2a1512" />

      {/* Slits, lip and claws. */}
      <path d={band([56, 166], [69, 153])} fill="#0a0f1e" />
      {slits.map((path) => <path key={path} d={path} fill="#2b1a1c" />)}
      <path d={band([53, 177], [60, 163])} className={styles.deep} />
      <path d={band([40, 177], [54, 177])} className={styles.metal} />
      <path d={band([40, 177], [54, 177], 34, 90, 8)} className={styles.shade} />
      <path d={band([40, 177], [54, 177], 66, 90, 5)} className={styles.deep} />
      <path d={band([49.5, 177], [54, 177], -90, 34, 12)} className={styles.shade} />
      <path d={band([40, 158], [40, 177], -90, 90, 20)} className={styles.metal} />
      <path d={band([40, 172], [42.5, 177], -88, 60, 20)} className={styles.shine} />
      {[-76, -44, 0, 44, 76].map((round) => <path key={round} d={octagon(Number(point(47, 177, round).split(" ")[0]), Number(point(47, 177, round).split(" ")[1]), 4.6 * Math.cos((round * Math.PI) / 180) + 0.8)} className={styles.deep} />)}
      {nearClaws.map(({ light, dark, edge }, index) => (
        <g key={edge}>
          <path d={light} className={index < 2 ? styles.shine : styles.metal} />
          <path d={dark} className={index < 2 ? styles.metal : styles.shade} />
        </g>
      ))}
    </svg>
  );
}

/** What the fire lights up on the near side. Its brightness is the fire's own, moment by moment. */
export function TorchLight() {
  return (
    <svg viewBox="0 0 440 214" className={styles.light} aria-hidden>
      <g className={styles.halo}>{slashes.map((path) => <path key={path} d={path} />)}</g>
      {slashes.map((path) => <path key={path} d={path} fill="#ff7a14" />)}
      {[-39, -13.5, 12].map((offset) => <path key={offset} d={slash(center + offset + 3.6, 101, 25, 7.4)} fill="#ffd667" />)}
      {slits.map((path) => <path key={path} d={path} fill="#ff8d1f" />)}
      <path d={octagon(center, 159, 10.5)} fill="#ff7a14" />
      <path d={octagon(center - 1.4, 157.4, 5.6)} fill="#ffe08a" />
      <path d={band([40, 158], [40, 163.5], -90, 90, 20)} fill="#fff0b8" />
      {nearClaws.map(({ edge }) => <path key={edge} d={edge} fill="none" stroke="#fff3c4" strokeWidth="3.4" strokeLinejoin="round" />)}
      <path d={band([69, 151], [84, 146])} fill="#ff6a1a" opacity=".22" />
    </svg>
  );
}
