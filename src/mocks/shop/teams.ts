import { shopSquads } from "./squads.generated";

/** What a team's whole look is made of, besides one of its players. */
export type ShopTeam = {
  /** The frame it is known by. */
  frameId: string;
  /** Short enough for a card. */
  name: string;
  bannerId: string;
  /** The light around somebody who wears all three, and what it is called. */
  glow: string;
  colour: string;
  /** Its stripes, left to right, for the edges of a card. */
  stripes: string;
  /** Who can be on show in the daily deal and the full looks: their picture is right, and sits well in the frame. */
  stars: readonly string[];
};

const team = (frameId: string, name: string, bannerId: string, glow: string, colour: string, stripes: string, stars: readonly string[]): ShopTeam => ({ frameId, name, bannerId, glow, colour, stripes, stars });
const football = "stadium_night", basketball = "hardwood", cricket = "floodlights";

export const shopTeams: readonly ShopTeam[] = [
  team("frame_liv", "Liverpool", football, "#ff3b46", "red", "#ff2a38,#ffd23f 50%,#ff2a38", ["ned-virgil-van-dijk", "ger-florian-wirtz", "ned-cody-gakpo", "arg-alexis-mac-allister"]),
  team("frame_ars", "Arsenal", football, "#ff3b46", "red", "#ff2a38,#fff 50%,#ff2a38", ["eng-bukayo-saka", "fra-william-saliba", "eng-declan-rice", "ger-kai-havertz"]),
  team("frame_mc", "Man City", football, "#6fc8ff", "blue", "#6cabdd,#fff 50%,#6cabdd", ["eng-phil-foden", "arg-enzo-fernandez", "bel-jeremy-doku"]),
  team("frame_mu", "Man Utd", football, "#ff4038", "red", "#ff2a38,#ffd21f 50%,#ff2a38", ["por-bruno-fernandes", "bra-matheus-cunha", "eng-marcus-rashford"]),
  team("frame_cfc", "Chelsea", football, "#3f7bff", "blue", "#2f6bff,#fff 50%,#2f6bff", ["eng-cole-palmer", "eng-reece-james"]),
  team("frame_avl", "Aston Villa", football, "#d0508f", "claret", "#b02a63,#8fd3ff 50%,#b02a63", ["bel-amadou-onana"]),
  team("frame_rma", "Real Madrid", football, "#ffcf4a", "gold", "#fff,#febe10 50%,#fff", ["fra-kylian-mbappe", "bra-vinicius-junior", "eng-jude-bellingham", "uru-federico-valverde", "fra-aurelien-tchouameni", "esp-dean-huijsen"]),
  team("frame_fcb", "Barcelona", football, "#c02fae", "violet", "#2f6bff,#d4145a 50%,#ffc62b", ["esp-rodri", "esp-lamine-yamal", "bra-raphinha", "esp-pedri-gonzalez", "esp-pau-cubarsi"]),
  team("frame_atm", "Atletico", football, "#ff4038", "red", "#ff2a38,#fff 50%,#2f6bff", ["arg-julian-alvarez", "arg-cristian-romero"]),
  team("frame_rso", "Real Sociedad", football, "#3f9bff", "blue", "#2f8bff,#fff 50%,#2f8bff", ["jpn-takefusa-kubo", "esp-mikel-oyarzabal"]),
  team("frame_int", "Inter", football, "#2f8bff", "blue", "#2f8bff,#ffd21f 50%,#2f8bff", []),
  team("frame_mil", "AC Milan", football, "#ff3b46", "red", "#ff2a38,#fff 50%,#ff2a38", ["fra-mike-maignan"]),
  team("frame_bay", "Bayern", football, "#ff3b56", "red", "#ff2a48,#fff 50%,#2f8bff", ["eng-harry-kane", "fra-michael-olise"]),
  team("frame_ind", "India", cricket, "#2f7bff", "blue", "#ff9a3d,#fff 50%,#23b35a", ["cricket-rcb-virat-kohli", "cricket-mi-jasprit-bumrah", "cricket-mi-suryakumar-yadav", "cricket-gt-shubman-gill", "cricket-mi-rohit-sharma", "cricket-mi-hardik-pandya"]),
  team("frame_eng", "England", cricket, "#ff5a6a", "red", "#fff,#e21e2b 50%,#fff", ["cricket-gt-jos-buttler", "cricket-rcb-phil-salt", "cricket-mi-will-jacks"]),
  team("frame_wi", "West Indies", cricket, "#ffb52e", "gold", "#d4145a,#ffc62b 50%,#23b35a", ["cricket-kkr-sunil-narine", "cricket-lsg-nicholas-pooran", "cricket-gt-jason-holder"]),
  team("frame_sl", "Sri Lanka", cricket, "#ffb52e", "gold", "#2f6bff,#ffc62b 50%,#d4145a", ["cricket-dc-pathum-nissanka", "cricket-dc-dushmantha-chameera"]),
  team("frame_rbr", "Red Bull", "red_bull_racing", "#5a6bff", "blue", "#2f4bff,#ff2a48 50%,#ffc62b", ["max-verstappen", "arvid-lindblad"]),
  team("frame_fer", "Ferrari", "ferrari", "#ff3b30", "red", "#ff2a1f,#ffd21f 50%,#ff2a1f", ["charles-leclerc", "lewis-hamilton"]),
  team("frame_mcl", "McLaren", "mclaren", "#ff9426", "orange", "#ff8700,#4fd0ff 50%,#ff8700", ["lando-norris", "oscar-piastri"]),
  team("frame_mer", "Mercedes", "mercedes", "#1fe0cc", "teal", "#00d2be,#fff 50%,#00d2be", ["george-russell", "kimi-antonelli"]),
  team("frame_ast", "Aston Martin", "aston_martin", "#2fd08a", "green", "#0aa57e,#cedc00 50%,#0aa57e", ["fernando-alonso", "lance-stroll"]),
  team("frame_wil", "Williams", "williams", "#3fb4ff", "blue", "#00a3e0,#fff 50%,#00a3e0", ["carlos-sainz", "alexander-albon"]),
  team("frame_lal", "LA Lakers", basketball, "#a86bff", "violet", "#8a4bd6,#fdb927 50%,#8a4bd6", ["lal-austin-reaves"]),
  team("frame_bos", "Boston", basketball, "#16c172", "green", "#0f8f54,#fff 50%,#0f8f54", ["bos-jayson-tatum", "bos-derrick-white"]),
  team("frame_gsw", "Golden State", basketball, "#ffc72c", "gold", "#2f6bff,#ffc72c 50%,#2f6bff", ["gsw-brandin-podziemski"]),
  team("frame_mia", "Miami", basketball, "#ff3f6e", "red", "#e0245e,#f9a01b 50%,#e0245e", ["mia-bam-adebayo"]),
  team("frame_nyk", "New York", basketball, "#ff8a2e", "orange", "#f58426,#3f9bff 50%,#f58426", ["nyk-jalen-brunson", "nyk-mikal-bridges"]),
  team("frame_dal", "Dallas", basketball, "#3f8fff", "blue", "#0070d6,#fff 50%,#0070d6", ["dal-cooper-flagg"]),
  team("frame_alcaraz", "Alcaraz", "sunburst", "#ffb52e", "gold", "#ff2a38,#ffc62b 50%,#ff2a38", ["carlos-alcaraz"]),
  team("frame_sinner", "Sinner", "green_red", "#2fd08a", "green", "#23b35a,#fff 50%,#ff2a38", ["jannik-sinner"]),
  team("frame_djokovic", "Djokovic", "nebula", "#5a8bff", "blue", "#ff2a48,#fff 50%,#2f6bff", ["novak-djokovic"]),
];

export const squadOf = (frameId: string): readonly string[] => shopSquads[frameId] ?? [];
