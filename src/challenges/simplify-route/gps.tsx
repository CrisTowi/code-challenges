// Dashboard GPS: the original route drawn move by move on a grid. Moves that
// cancel out fade to red, the moves still on the stack glow cyan, and while
// driving the car marker slides along the simplified route.

import type { Dir } from "./sprites";

const U = 10; // map units per move
const STEP: Record<Dir, [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };

const COLORS = {
  bg: "#0b1a2a",
  grid: "#132a40",
  pending: "#3a5670",
  current: "#f5c518",
  kept: "#5fe3ff",
  cancelled: "#7a2430",
  driven: "#f5c518",
  car: "#f5c518",
  start: "#3ee07a",
};

export type SegState = "pending" | "current" | "kept" | "cancelled" | "driven";

function walk(dirs: string[]): [number, number][] {
  const pts: [number, number][] = [[0, 0]];
  for (const d of dirs) {
    const [dx, dy] = STEP[d as Dir] ?? [0, 0];
    const [x, y] = pts[pts.length - 1];
    pts.push([x + dx, y + dy]);
  }
  return pts;
}

export function Gps({
  input,
  segStates,
  car,
  carMs,
}: {
  input: string[];
  segStates: SegState[];
  /** car position, in moves from the start */
  car: [number, number];
  carMs: number;
}) {
  const pts = walk(input);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs) - 1;
  const maxX = Math.max(...xs) + 1;
  const minY = Math.min(...ys) - 1;
  const maxY = Math.max(...ys) + 1;
  // keep a roughly 2:1 screen filled
  const spanX = Math.max(maxX - minX, (maxY - minY) * 2, 4);
  const spanY = Math.max(maxY - minY, spanX / 2);
  const ox = (minX + maxX) / 2 - spanX / 2;
  const oy = (minY + maxY) / 2 - spanY / 2;
  const vb = `${ox * U} ${oy * U} ${spanX * U} ${spanY * U}`;

  const seg = (i: number) => {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const x = Math.min(x1, x2) * U - 1;
    const y = Math.min(y1, y2) * U - 1;
    return { x, y, w: Math.abs(x2 - x1) * U + 2, h: Math.abs(y2 - y1) * U + 2 };
  };

  // paint order: faded first, highlights on top
  const order: SegState[] = ["cancelled", "pending", "kept", "driven", "current"];
  const end = pts[pts.length - 1];

  const gridLines = [];
  for (let gx = Math.floor(ox); gx <= ox + spanX; gx++)
    gridLines.push(<rect key={`gx${gx}`} x={gx * U} y={oy * U} width={0.5} height={spanY * U} fill={COLORS.grid} />);
  for (let gy = Math.floor(oy); gy <= oy + spanY; gy++)
    gridLines.push(<rect key={`gy${gy}`} x={ox * U} y={gy * U} width={spanX * U} height={0.5} fill={COLORS.grid} />);

  return (
    <svg viewBox={vb} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" shapeRendering="crispEdges">
      <rect x={ox * U} y={oy * U} width={spanX * U} height={spanY * U} fill={COLORS.bg} />
      {gridLines}

      {order.flatMap((state) =>
        segStates.map((s, i) => {
          if (s !== state) return null;
          const r = seg(i);
          return <rect key={`s${i}`} x={r.x} y={r.y} width={r.w} height={r.h} fill={COLORS[s]} />;
        }),
      )}

      {/* start */}
      <rect x={-2} y={-2} width={4} height={4} fill={COLORS.start} />

      {/* destination: checkered flag */}
      <g transform={`translate(${end[0] * U} ${end[1] * U})`}>
        <rect x={-0.5} y={-9} width={1} height={9} fill="#f8fafc" />
        {[0, 1, 2].flatMap((i) =>
          [0, 1].map((r) => (
            <rect key={`f${i}${r}`} x={0.5 + i * 2} y={-9 + r * 2} width={2} height={2} fill={(i + r) % 2 ? "#1a1028" : "#f8fafc"} />
          )),
        )}
      </g>

      {/* car */}
      <g style={{ transform: `translate(${car[0] * U}px, ${car[1] * U}px)`, transition: `transform ${carMs}ms linear` }}>
        <rect x={-3} y={-3} width={6} height={6} fill="#1a1028" />
        <rect x={-2} y={-2} width={4} height={4} fill={COLORS.car} />
      </g>
    </svg>
  );
}

export function position(dirs: string[]): [number, number] {
  const pts = walk(dirs);
  return pts[pts.length - 1];
}
