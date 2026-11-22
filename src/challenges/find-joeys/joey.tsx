// Original pixel-art Joey: a boxing kangaroo with headgear, gloves and trunks.

const PALETTE: Record<string, string> = {
  K: "#1a1028", // outline
  F: "#c2703a", // fur
  f: "#8a4a22", // fur shade
  B: "#f0c891", // belly / snout
  P: "#f4a3a0", // inner ear
  R: "#e11d2a", // gloves + headgear
  r: "#8f1018", // red shade
  W: "#f8fafc", // cuffs / stripe
  U: "#1d3fd6", // trunks
  u: "#0f2280", // trunks shade
  G: "#f5c518", // gold
  M: "#38bdf8", // mouthguard
};

type Layer = { y: number; rows: string[] };

// 24 × 26, facing right.
const BASE: string[] = [
  "...........KK.KK........",
  "..........KFPKFPK.......",
  "..........KFPKFPK.......",
  "..........KFFKFFK.......",
  ".........KRRRRRRK.......",
  "........KRRFFFFFRKK.....",
  "........KRFFFFKFFFFK....",
  "........KRRFFFFFFFFFKK..",
  ".........KRFFFFFBBBBBKK.",
  ".........KFFFFFBBMMMBK..",
  "..........KFFFFKKKKKK...",
  ".........KFFBBBBK.......",
  "........KFFBBBBBBK......",
  ".......KFFFBBBBBBK......",
  ".......KFFFBBBBBBK......",
  ".......KFFFBKKKBBK......",
  ".......KfFFFBBBBBK......",
  "......KGGGGGGGGGGK......",
  "......KUUUUUUUUUUK......",
  "....KKKUWUUUUUUUUK......",
  "...KFFKUWUUUKUUUuK......",
  "..KFFK.KuuuK.KuuK.......",
  ".KFFK..KFFFFK.KFK.......",
  ".KFK...KFFFFFKKFFK......",
  "KFK.....KFFFFFFFFFKKKK..",
  "KK......KKKKKKKKKKKKKKK.",
];

const GUARD: Layer = {
  y: 11,
  rows: [
    "................KKKK....",
    "...............KRRRRK...",
    "..............WKRRrRK...",
    "...............KRrrRK...",
    "................KKKK....",
  ],
};

const RAISED: Layer = {
  y: 0,
  rows: [
    ".KKKK...................",
    "KRRRRK..................",
    "KRRrRK..................",
    "KRrrRK..................",
    ".KWWK...................",
    "..KFFK..................",
    "...KFFK.................",
    "....KFFK................",
    ".....KFFK...............",
    "......KFFK..............",
    ".......KFFK.............",
    "........KFFK............",
  ],
};

const HAPPY_EYE: Layer = { y: 5, rows: ["..............K.........", ".............KFK........"] };
const CLOSED_EYE: Layer = { y: 6, rows: [".............KKK........"] };

const TEAR: Layer = { y: 7, rows: ["..............M.........", "..............M........."] };

const GLOVES_DOWN: Layer = {
  y: 18,
  rows: [
    "................KKKK....",
    "...............KRRRRK...",
    "...............KRRrRK...",
    "...............KRrrRK...",
    "................KKKK....",
  ],
};

const BABY: Layer = {
  y: 12,
  rows: [
    "...........KK.KK........",
    "..........KFFFFFK.......",
    "..........KFKFKFK.......",
    "..........KRFFFRK.......",
  ],
};

const BELT: Layer = { y: 16, rows: ["...........KKKKK........", "..........KGWWWGK.......", "...........KKKKK........"] };

export type JoeyPose = "guard" | "cheer" | "win" | "sad";

const POSES: Record<JoeyPose, Layer[]> = {
  guard: [GUARD],
  cheer: [HAPPY_EYE, RAISED],
  win: [HAPPY_EYE, RAISED, BELT],
  sad: [CLOSED_EYE, TEAR, GLOVES_DOWN],
};

function compose(base: string[], layers: Layer[]): string[][] {
  const grid = base.map((r) => r.split(""));
  for (const { y, rows } of layers) {
    rows.forEach((row, dy) => {
      row.split("").forEach((c, x) => {
        if (c !== "." && grid[y + dy] && x < grid[y + dy].length) grid[y + dy][x] = c;
      });
    });
  }
  return grid;
}

export function PixelGrid({ grid, px, className }: { grid: string[][]; px: number; className?: string }) {
  const h = grid.length;
  const w = Math.max(...grid.map((r) => r.length));
  return (
    <svg className={className} width={w * px} height={h * px} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges">
      {grid.flatMap((row, y) =>
        row.map((c, x) => (c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={PALETTE[c]} />)),
      )}
    </svg>
  );
}

export function JoeySprite({ pose, showBaby = false, px = 4 }: { pose: JoeyPose; showBaby?: boolean; px?: number }) {
  const layers = showBaby ? [BABY, ...POSES[pose]] : POSES[pose];
  return <PixelGrid grid={compose(BASE, layers)} px={px} />;
}

// ─── small HUD icon ───────────────────────────────────────────────────────────

const GLOVE_ICON = [".KKKK.", "KRRRRK", "KRRrRK", "KRrrRK", ".KWWK.", ".KKKK."];

export function GloveIcon() {
  return <PixelGrid grid={GLOVE_ICON.map((r) => r.split(""))} px={3} />;
}
