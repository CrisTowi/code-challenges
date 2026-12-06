// Original pixel-art sprites for the cockpit: the driver's face in the
// rear-view mirror, the steering wheel, direction arrows and a "?" bubble.

export const PALETTE: Record<string, string> = {
  K: "#1a1028", // outline
  S: "#f2c39b", // skin
  s: "#c98d66", // skin shade
  H: "#3b2416", // hair
  R: "#e11d2a", // headband / hub / jacket
  r: "#8f1018", // jacket shade
  W: "#f8fafc", // white
  P: "#f4a3a0", // blush
  M: "#b3122a", // open mouth
  G: "#2b2b3a", // wheel grip
  g: "#4a4a60", // wheel grip highlight
  L: "#9aa3b5", // spokes
  l: "#6b7385", // spoke shade
  Y: "#f5c518", // gold / sign arrow
  C: "#5fe3ff", // cyan
};

type Layer = { y: number; rows: string[] };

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

export function PixelGrid({
  grid,
  px,
  className,
  color,
}: {
  grid: string[][];
  px: number;
  className?: string;
  /** Overrides every non-outline color (used to tint arrows). */
  color?: string;
}) {
  const h = grid.length;
  const w = Math.max(...grid.map((r) => r.length));
  return (
    <svg className={className} width={w * px} height={h * px} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges">
      {grid.flatMap((row, y) =>
        row.map((c, x) =>
          c === "." ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={color && c !== "K" ? color : PALETTE[c]} />
          ),
        ),
      )}
    </svg>
  );
}

// ─── driver face (18 × 14) ────────────────────────────────────────────────────

const FACE: string[] = [
  "....KKKKKKKKKK....",
  "...KHHHHHHHHHHK...",
  "..KHHHHHHHHHHHHK..",
  "..KRRRRRRRRRRRRK..",
  ".KSSSSSSSSSSSSSSK.",
  ".KSSSSSSSSSSSSSSK.",
  "KsSSSSSSSSSSSSSSsK",
  "KsSSSSSSSSSSSSSSsK",
  ".KSSSSSSssSSSSSSK.",
  ".KSSSSSSSSSSSSSSK.",
  ".KSSSSSSSSSSSSSSK.",
  "..KSSSSSSSSSSSSK..",
  "...KSSSSSSSSSSK...",
  "....KKKKKKKKKK....",
];

export type Mood = "confused" | "determined" | "happy";

const MOODS: Record<Mood, Layer[]> = {
  // one brow up, eyes glancing sideways, wobbly mouth
  confused: [
    {
      y: 4,
      rows: [
        "...KK.............",
        "...........KKK....",
        "....WK......WK....",
        "....WK......WK....",
      ],
    },
    { y: 10, rows: [".......K.K.K......", "......K.K.K......."] },
  ],
  // brows angled in, steady eyes, flat mouth
  determined: [
    {
      y: 4,
      rows: [
        "...KK........KK...",
        ".....KK....KK.....",
        "....KK......KK....",
        "....KK......KK....",
      ],
    },
    { y: 10, rows: [".......KKKK......."] },
  ],
  // brows up, eyes closed ^ ^, blush, big open smile
  happy: [
    {
      y: 4,
      rows: [
        "....KK......KK....",
        "..................",
        ".....K......K.....",
        "....K.K....K.K....",
        "..PP..........PP..",
      ],
    },
    { y: 9, rows: ["......KKKKKK......", ".......KMMK.......", "........KK........"] },
  ],
};

export function DriverFace({ mood, px = 3 }: { mood: Mood; px?: number }) {
  return <PixelGrid grid={compose(FACE, MOODS[mood])} px={px} />;
}

const QUESTION = [".KKK.", "K...K", "....K", "...K.", "..K..", ".....", "..K.."];

export function QuestionMark({ px = 3 }: { px?: number }) {
  return <PixelGrid grid={QUESTION.map((r) => r.split(""))} px={px} color={PALETTE.Y} />;
}

// ─── steering wheel (48 × 48, built procedurally) ─────────────────────────────

const WHEEL: string[][] = (() => {
  const n = 48;
  const c = (n - 1) / 2;
  const grid: string[][] = [];
  for (let y = 0; y < n; y++) {
    const row: string[] = [];
    for (let x = 0; x < n; x++) {
      const r = Math.hypot(x - c, y - c);
      let ch = ".";
      if (r < 24 && r >= 23) ch = "K";
      else if (r < 23 && r >= 20) ch = y < 12 && r < 22 ? "g" : "G";
      else if (r < 20 && r >= 19) ch = "K";
      else if (r < 6 && r >= 5) ch = "K";
      else if (r < 5) ch = r < 2 ? "Y" : "R";
      else if (r < 19) {
        const dy = Math.abs(y - c);
        const dx = Math.abs(x - c);
        const horiz = dy < 3;
        const down = y > c && dx < 3;
        if (horiz || down) {
          const edge = (horiz && dy >= 2.5 && !down) || (down && dx >= 2.5 && !horiz);
          ch = edge ? "K" : horiz && y > c ? "l" : "L";
        }
      }
      row.push(ch);
    }
    grid.push(row);
  }
  return grid;
})();

// gripping fist with a red jacket cuff (12 × 14), placed at 10 and 2 o'clock
const HAND: string[] = [
  "...KKKKKK...",
  "..KSSSSSSK..",
  ".KSSSSSSSSK.",
  "KSSSKSSKSSSK",
  "KSSSKSSKSSSK",
  "KSSSSSSSSSSK",
  "KsSSKSSKSSsK",
  "KsSSKSSKSSsK",
  "KsSSSSSSSSsK",
  ".KssSSSSssK.",
  "..KKKKKKKK..",
  "..KRRRRRRK..",
  "..KRRRRRRK..",
  "..KrRRRRrK..",
];

const WHEEL_WITH_HANDS: string[][] = (() => {
  const grid = WHEEL.map((r) => [...r]);
  const place = (rows: string[], x0: number, y0: number) =>
    rows.forEach((row, dy) =>
      row.split("").forEach((c, dx) => {
        if (c !== ".") grid[y0 + dy][x0 + dx] = c;
      }),
    );
  place(HAND, 0, 7);
  place(HAND.map((r) => r.split("").reverse().join("")), WHEEL.length - 12, 7);
  return grid;
})();

export function SteeringWheel({ px = 3 }: { px?: number }) {
  return <PixelGrid grid={WHEEL_WITH_HANDS} px={px} />;
}

// ─── direction arrows (7 × 7) ─────────────────────────────────────────────────

export type Dir = "N" | "E" | "S" | "W";

const ARROW_UP = ["...Y...", "..YYY..", ".YYYYY.", "YYYYYYY", "..YYY..", "..YYY..", "..YYY.."];

function rotateCW(g: string[][]): string[][] {
  const h = g.length;
  const w = g[0].length;
  return Array.from({ length: w }, (_, x) => Array.from({ length: h }, (_, y) => g[h - 1 - y][x]));
}

const ARROWS: Record<Dir, string[][]> = (() => {
  const n = ARROW_UP.map((r) => r.split(""));
  const e = rotateCW(n);
  const s = rotateCW(e);
  const w = rotateCW(s);
  return { N: n, E: e, S: s, W: w };
})();

export function Arrow({ dir, px = 2, color }: { dir: Dir; px?: number; color?: string }) {
  const grid = ARROWS[dir] ?? ARROWS.N;
  return <PixelGrid grid={grid} px={px} color={color} />;
}

export function arrowGrid(dir: Dir): string[][] {
  return ARROWS[dir] ?? ARROWS.N;
}
