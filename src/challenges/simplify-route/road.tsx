// First-person pixel road, drawn row by row in a 160 × 80 viewBox.
// Everything is static per step: the road only changes shape (curve) and the
// stripes shift a little when the car advances one move.

import type { ReactElement } from "react";
import { arrowGrid, PALETTE, type Dir } from "./sprites";

const W = 160;
const H = 80;
const HORIZON = 34;
const ROWS = H - HORIZON;

const C = {
  sky: ["#4fb3f0", "#6ac3f4", "#88d2f7", "#a8e0fa"],
  hillFar: "#5a9fb5",
  hillNear: "#2f8f5b",
  grassA: "#58b33a",
  grassB: "#4a9e30",
  roadA: "#5b5b6b",
  roadB: "#535363",
  rumbleA: "#e11d2a",
  rumbleB: "#f8fafc",
  dash: "#f8fafc",
  frame: "#16121f",
  frameEdge: "#2a2238",
  sign: "#1f7a46",
  pole: "#9aa3b5",
};

export type Turn = -1 | 0 | 1;

interface RoadProps {
  /** -1 left, 0 straight, 1 right */
  curve: Turn;
  /** advances the stripes; changes by one per move driven */
  travel: number;
  /** roadside sign for the move being driven */
  sign: { dir: Dir; turn: Turn } | null;
  /** how close the finish is: 0 at the horizon … 1 reached */
  finish: number;
}

/** Depth 0 (horizon) … 1 (bottom of the windshield) for a ground row. */
const depth = (y: number) => (y - HORIZON + 1) / ROWS;
const roadHalf = (z: number) => 1.5 + z * 72;
const roadCenter = (z: number, curve: number) => W / 2 + curve * 46 * (1 - z) * (1 - z);

function px(key: string, x: number, y: number, w: number, h: number, fill: string) {
  const x0 = Math.round(x);
  const x1 = Math.round(x + w);
  if (x1 <= x0 || h <= 0) return null;
  return <rect key={key} x={x0} y={y} width={x1 - x0} height={h} fill={fill} />;
}

function hillHeight(x: number, far: boolean) {
  const h = far
    ? 6 + 3 * Math.sin(x * 0.07) + 2 * Math.sin(x * 0.19 + 1)
    : 3 + 2.5 * Math.sin(x * 0.11 + 2) + 1.5 * Math.sin(x * 0.27);
  return Math.max(1, Math.round(h));
}

export function Road({ curve, travel, sign, finish }: RoadProps) {
  const out: (ReactElement | null)[] = [];

  // sky bands
  const band = Math.ceil(HORIZON / C.sky.length);
  C.sky.forEach((c, i) => out.push(px(`sky${i}`, 0, i * band, W, band, c)));

  // hills, in 2px columns
  for (let x = 0; x < W; x += 2) {
    const far = hillHeight(x, true);
    const near = hillHeight(x, false);
    out.push(px(`hf${x}`, x, HORIZON - far, 2, far, C.hillFar));
    out.push(px(`hn${x}`, x, HORIZON - near, 2, near, C.hillNear));
  }

  // ground, one row at a time
  for (let y = HORIZON; y < H; y++) {
    const z = depth(y);
    const half = roadHalf(z);
    const cx = roadCenter(z, curve);
    const stripe = Math.floor(5 / z + travel * 1.5) % 2 === 0;
    const rumble = Math.max(1, half * 0.13);
    out.push(px(`g${y}`, 0, y, W, 1, stripe ? C.grassA : C.grassB));
    out.push(px(`rl${y}`, cx - half - rumble, y, rumble, 1, stripe ? C.rumbleA : C.rumbleB));
    out.push(px(`rr${y}`, cx + half, y, rumble, 1, stripe ? C.rumbleA : C.rumbleB));
    out.push(px(`r${y}`, cx - half, y, half * 2, 1, stripe ? C.roadA : C.roadB));
    if (stripe && z > 0.08) {
      const dw = Math.max(1, half * 0.035);
      out.push(px(`d${y}`, cx - dw / 2, y, dw, 1, C.dash));
    }
  }

  // finish arch + line + flag, always on the road ahead
  out.push(...finishLine(finish, curve));

  // roadside sign for the current move
  if (sign && finish < 1) out.push(...roadSign(sign, curve));

  // windshield frame: roof and stepped A-pillars
  out.push(px("roof", 0, 0, W, 3, C.frame));
  out.push(px("roofEdge", 0, 3, W, 1, C.frameEdge));
  for (let y = 0; y < H; y++) {
    const w = Math.round(14 - y * 0.13);
    if (w <= 0) continue;
    out.push(px(`pl${y}`, 0, y, w, 1, C.frame));
    out.push(px(`ple${y}`, w, y, 1, 1, C.frameEdge));
    out.push(px(`pr${y}`, W - w, y, w, 1, C.frame));
    out.push(px(`pre${y}`, W - w - 1, y, 1, 1, C.frameEdge));
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" shapeRendering="crispEdges" style={{ display: "block" }}>
      {out}
    </svg>
  );
}

function roadSign({ dir, turn }: { dir: Dir; turn: Turn }, curve: number): ReactElement[] {
  // planted at mid depth on the side the road turns away from, so it stays clear
  const y = HORIZON + 18;
  const z = depth(y);
  const side = turn < 0 ? 1 : turn > 0 ? -1 : 1;
  const x = roadCenter(z, curve) + side * (roadHalf(z) + 10) - (side < 0 ? 26 : 0);
  const sx = Math.round(x);
  const top = y - 22;
  const els: ReactElement[] = [];
  els.push(<rect key="sp" x={sx + 12} y={top + 14} width={2} height={y - top - 14} fill={C.pole} />);
  els.push(<rect key="sk" x={sx - 1} y={top - 1} width={28} height={16} fill={PALETTE.K} />);
  els.push(<rect key="sb" x={sx} y={top} width={26} height={14} fill={C.sign} />);
  els.push(<rect key="si" x={sx + 1} y={top + 1} width={24} height={1} fill="#3fa36a" />);
  const g = arrowGrid(dir);
  g.forEach((row, ry) =>
    row.forEach((c, rx) => {
      if (c === ".") return;
      els.push(
        <rect key={`sa${rx}-${ry}`} x={sx + 3 + rx} y={top + 4 + ry} width={1} height={1} fill={PALETTE.W} />,
      );
    }),
  );
  els.push(
    <text
      key="st"
      x={sx + 18}
      y={top + 11}
      fontFamily="'Press Start 2P', monospace"
      fontSize={7}
      fill={PALETTE.W}
      textAnchor="middle"
    >
      {dir}
    </text>,
  );
  return els;
}

/**
 * Finish arch, checkered line and flag. `progress` 0 puts them at the horizon,
 * 1 right in front of the car; everything scales with depth and follows the bend.
 */
function finishLine(progress: number, curve: number): ReactElement[] {
  const near = HORIZON + 20;
  const y = Math.round(HORIZON + 2 + progress * (near - HORIZON - 2));
  const z = depth(y);
  const s = z / depth(near);
  const half = roadHalf(z);
  const cx = roadCenter(z, curve);
  const els: ReactElement[] = [];
  const cell = Math.max(1, Math.round(3 * s));
  const post = Math.max(1, Math.round(3 * s));
  const k = (c: number) => (c % 2 ? PALETTE.K : PALETTE.W);

  // checkered line across the road
  const lx = Math.round(cx - half);
  const lw = Math.max(1, Math.round(half * 2));
  const lh = Math.max(1, Math.round(2 * s));
  for (let i = 0; i * cell < lw; i++) {
    for (let r = 0; r < 2; r++) {
      els.push(
        <rect key={`fl${i}-${r}`} x={lx + i * cell} y={y + r * lh} width={Math.min(cell, lw - i * cell)} height={lh} fill={k(i + r)} />,
      );
    }
  }

  // arch posts and a checkered banner
  const postH = Math.max(3, Math.round(28 * s));
  const top = y - postH;
  const left = Math.round(cx - half - 2 * post);
  const right = Math.round(cx + half + post);
  els.push(<rect key="apl" x={left} y={top} width={post} height={postH + lh * 2} fill={PALETTE.K} />);
  els.push(<rect key="apr" x={right} y={top} width={post} height={postH + lh * 2} fill={PALETTE.K} />);
  const bw = right + post - left;
  els.push(<rect key="abk" x={left} y={top - 1} width={bw} height={cell * 2 + 2} fill={PALETTE.K} />);
  for (let i = 0; i * cell < bw - 2; i++) {
    for (let r = 0; r < 2; r++) {
      els.push(
        <rect key={`ab${i}-${r}`} x={left + 1 + i * cell} y={top + r * cell} width={Math.min(cell, bw - 2 - i * cell)} height={cell} fill={k(i + r)} />,
      );
    }
  }

  // a big checkered flag on a pole at the roadside
  const fx = Math.round(cx + half + 16 * s);
  const fy = Math.round(y - 34 * s);
  els.push(<rect key="fp" x={fx} y={fy} width={Math.max(1, Math.round(2 * s))} height={y + lh * 2 - fy} fill={PALETTE.K} />);
  const fx0 = fx + Math.max(1, Math.round(2 * s));
  els.push(<rect key="fk" x={fx0} y={fy - 1} width={cell * 6 + 2} height={cell * 4 + 2} fill={PALETTE.K} />);
  for (let i = 0; i < 6; i++) {
    for (let r = 0; r < 4; r++) {
      els.push(<rect key={`ff${i}-${r}`} x={fx0 + 1 + i * cell} y={fy + r * cell} width={cell} height={cell} fill={k(i + r)} />);
    }
  }
  return els;
}
