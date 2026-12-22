import styles from "./pet.module.css";

/**
 * The pets to choose from. Every pet is a 16 by 14 grid of letters plus a palette, and all of them share the
 * same legs, arms, face spots and animations, so each one moves exactly like the others.
 */

export type PetId = "poppy" | "capy" | "axo" | "boo" | "robo" | "zorp" | "ribbit" | "mochi";

export type PetDef = {
  id: PetId;
  name: string;
  tagline: string;
  /** Fourteen rows of sixteen letters; a dot is empty. The first row of colour "o" is the outline. */
  rows: string[];
  palette: Record<string, string>;
  limb: string;
  /** Mouth, sleeping eyes and the like. */
  ink: string;
  /** Eye boxes and colour; null for pets whose eyes are part of the drawing. */
  eyes: { color: string; w: number; h: number; xs: [number, number]; y: number; shine: boolean } | null;
  cheek: string | null;
};

const TOP_ROUND = ["....oooooooo....", "..ooobbbbbbooo..", ".obbbbbbbbbbbbo.", ".obbbbbbbbbbbbo."];

/** The ten rows under the head: plain, or with a lighter belly. */
const MID = [
  "obbbbbbbbbbbbbbo",
  "obbbbbbbbbbbbbbo",
  "obbbbbbbbbbbbbbo",
  "obbbbbbbbbbbbbbo",
  "obbbbbbbbbbbbbbo",
  "obbbbbbbbbbbbbbo",
  ".obbbbbbbbbbbbo.",
  ".obbbbbbbbbbbbo.",
  "..ooobbbbbbooo..",
  "....oooooooooo..",
];
const withBelly = (mid: string[]) =>
  mid.map((text, i) => (i === 5 ? "obbbllllllllbbbo" : i === 6 || i === 7 ? ".obbllllllllbbo." : text));

const DOTS = { color: "#3f2a14", w: 2, h: 3, xs: [7, 12] as [number, number], y: 10, shine: true };

export const PETS: PetDef[] = [
  {
    id: "poppy",
    name: "Poppy",
    tagline: "Popcorn, the original",
    rows: [
      "......oooo......",
      "..ooooccccoo....",
      ".occccccyycoooo.",
      ".occccccccccccco",
      "oyyccccccccccyyo",
      "oycccccccccccyco",
      ".occccccccccccco",
      ".occccccccccccco",
      "occccccccccccco.",
      "occccccccccccco.",
      "oyccccccccccccco",
      ".oyycccccccccyco",
      "..ooocccooocccco",
      ".....ooo...oooo.",
    ],
    palette: { o: "#c2630a", c: "#fff3cf", y: "#fcc63d" },
    limb: "#8a4306",
    ink: "#3f2a14",
    eyes: DOTS,
    cheek: "#fb7185",
  },
  {
    id: "capy",
    name: "Capy",
    tagline: "Chill capybara, zero worries",
    rows: [
      "..oo........oo..",
      ".obbo......obbo.",
      "..oooooooooooo..",
      ".obbbbbbbbbbbbo.",
      ...withBelly(MID),
    ],
    palette: { o: "#6b4226", b: "#b07a52", l: "#d6ab80" },
    limb: "#6b4226",
    ink: "#2b1a0e",
    eyes: { ...DOTS, color: "#2b1a0e" },
    cheek: null,
  },
  {
    id: "axo",
    name: "Axo",
    tagline: "Smiling axolotl with frilly gills",
    rows: [
      "o..o........o..o",
      "oao.oooooooo.oao",
      "oa.oobbbbbboo.ao",
      ".oobbbbbbbbbbboo",
      ...withBelly(MID),
    ],
    palette: { o: "#be3f7d", b: "#f9a8d4", a: "#fb7185", l: "#fde2ef" },
    limb: "#be3f7d",
    ink: "#5b1236",
    eyes: { ...DOTS, color: "#5b1236" },
    cheek: "#f43f5e",
  },
  {
    id: "boo",
    name: "Boo",
    tagline: "A shy little ghost",
    rows: [
      ...TOP_ROUND,
      ...Array.from({ length: 9 }, () => "obbbbbbbbbbbbbbo"),
      "obbboobbbboobbbo",
    ],
    palette: { o: "#7c83e6", b: "#eef2ff" },
    limb: "#c7d2fe",
    ink: "#312e81",
    eyes: { ...DOTS, color: "#312e81" },
    cheek: "#f9a8d4",
  },
  {
    id: "robo",
    name: "Robo",
    tagline: "Beep boop, ready to roll",
    rows: [
      "......oaao......",
      ".......oo.......",
      "..oooooooooooo..",
      ".obbbbbbbbbbbbo.",
      "obbbbbbbbbbbbbbo",
      "obbbbbbbbbbbbbbo",
      "obbbvvvvvvvvbbbo",
      "obbbvvvvvvvvbbbo",
      "obbbvvvvvvvvbbbo",
      "obbbbbbbbbbbbbbo",
      "obbbbbbbbbbbbbbo",
      "obbbbbbbbbbbbbbo",
      ".oooooooooooooo.",
      "....oooooooooo..",
    ],
    palette: { o: "#475569", b: "#94a3b8", v: "#0f172a", a: "#f43f5e" },
    limb: "#475569",
    ink: "#0f172a",
    eyes: { color: "#22d3ee", w: 2, h: 3, xs: [7, 12], y: 10, shine: false },
    cheek: null,
  },
  {
    id: "zorp",
    name: "Zorp",
    tagline: "Friendly alien from planet Epic",
    rows: [
      "..aa........aa..",
      "...o........o...",
      "...oooooooooo...",
      ".oobbbbbbbbbboo.",
      ...MID,
    ],
    palette: { o: "#15803d", b: "#86efac", a: "#fde047" },
    limb: "#15803d",
    ink: "#052e16",
    eyes: { color: "#052e16", w: 3, h: 4, xs: [6, 12], y: 9, shine: true },
    cheek: null,
  },
  {
    id: "ribbit",
    name: "Ribbit",
    tagline: "Round, bouncy and always online",
    rows: [
      "..oooo....oooo..",
      ".owwwwo..owwwwo.",
      ".owwkwoooowkwwo.",
      ".obbbbbbbbbbbbo.",
      ...withBelly(MID),
    ],
    palette: { o: "#166534", b: "#4ade80", w: "#ffffff", k: "#0f172a", l: "#bbf7d0" },
    limb: "#166534",
    ink: "#052e16",
    eyes: null,
    cheek: "#fb7185",
  },
  {
    id: "mochi",
    name: "Mochi",
    tagline: "Lucky cat with a stripy forehead",
    rows: [
      ".oo..........oo.",
      ".opo........opo.",
      ".obbbbbbbbbbbbo.",
      ".obbbbbbbbbbbbo.",
      "obbbbbabbabbbbbo",
      ...withBelly(MID).slice(1),
    ],
    palette: { o: "#9a3412", b: "#fdba74", p: "#fda4af", a: "#c2410c", l: "#fff1e0" },
    limb: "#9a3412",
    ink: "#431407",
    eyes: { ...DOTS, color: "#431407" },
    cheek: "#fb7185",
  },
];

export const petById = (id: string): PetDef | undefined => PETS.find((pet) => pet.id === id);

/** Each colour is a single shape drawn over the silhouette, so no hairlines show between pixels at small sizes. */
function layers(def: PetDef) {
  const runs = (match: RegExp) =>
    def.rows
      .flatMap((text, y) => [...text.matchAll(match)].map((run) => `M${2 + run.index} ${4 + y}h${run[0].length}v1h-${run[0].length}z`))
      .join("");
  const underlay = { key: "under", d: runs(/[^.]+/g), fill: def.palette.o };
  const colours = Object.keys(def.palette)
    .filter((letter) => letter !== "o")
    .map((letter) => ({ key: letter, d: runs(new RegExp(`${letter}+`, "g")), fill: def.palette[letter] }))
    .filter((layer) => layer.d);
  return [underlay, ...colours];
}

/** Legs, arms, body and face. The caller supplies the svg, so the pet and its previews share one drawing. */
export function PetBody({ def }: { def: PetDef }) {
  const eyes = def.eyes;
  return (
    <g style={{ transform: "scaleX(var(--face, 1))", transformOrigin: "10px 11px" }}>
      <g className={styles.leg} fill={def.limb}>
        <rect x="6" y="17" width="2" height="4" />
        <rect x="5" y="20" width="1" height="1" />
      </g>
      <g className={styles.leg} fill={def.limb}>
        <rect x="12" y="17" width="2" height="4" />
        <rect x="14" y="20" width="1" height="1" />
      </g>
      <g className={styles.body}>
        <rect className={`${styles.arm} ${styles.armLeft}`} x="0" y="11" width="2" height="5" fill={def.limb} />
        <rect className={`${styles.arm} ${styles.armRight}`} x="18" y="11" width="2" height="5" fill={def.limb} />
        {layers(def).map((layer) => (
          <path key={layer.key} d={layer.d} fill={layer.fill} />
        ))}

        <g className={styles.face}>
          {eyes && (
            <g className={styles.eyes}>
              {eyes.xs.map((x) => (
                <g key={x}>
                  <rect x={x} y={eyes.y} width={eyes.w} height={eyes.h} fill={eyes.color} />
                  {eyes.shine && <rect x={x} y={eyes.y} width="1" height="1" fill="#fff" />}
                </g>
              ))}
            </g>
          )}
          <g className={styles.asleep} fill={def.ink}>
            <rect x="6" y="12" width="3" height="1" />
            <rect x="12" y="12" width="3" height="1" />
          </g>
          {def.cheek && (
            <>
              <rect x="5" y="13" width="2" height="1" fill={def.cheek} opacity=".65" />
              <rect x="14" y="13" width="2" height="1" fill={def.cheek} opacity=".65" />
            </>
          )}
          <g className={styles.smile} fill={def.ink}>
            <rect x="9" y="14" width="1" height="1" />
            <rect x="10" y="15" width="1" height="1" />
            <rect x="11" y="14" width="1" height="1" />
          </g>
          <rect className={styles.surprised} x="9" y="14" width="3" height="3" fill={def.ink} />
        </g>
      </g>
    </g>
  );
}
