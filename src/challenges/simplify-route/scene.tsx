import { useEffect } from "react";
import type { Snapshot } from "@framework";
import { getAudioContext, isMuted, playSundayFanfare } from "@framework/audio";
import type { SimplifyRouteState } from "./algorithm";
import { Road, type Turn } from "./road";
import { Gps, position, type SegState } from "./gps";
import { Arrow, DriverFace, QuestionMark, SteeringWheel, type Dir, type Mood } from "./sprites";
import styles from "./scene.module.css";

// ─── helpers (display only) ───────────────────────────────────────────────────

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const RIGHT_OF: Record<string, string> = { N: "E", E: "S", S: "W", W: "N" };
const NAMES: Record<string, string> = { N: "north", E: "east", S: "south", W: "west" };

function turnBetween(from: string | undefined, to: string): Turn {
  if (!from || from === to) return 0;
  if (RIGHT_OF[from] === to) return 1;
  if (RIGHT_OF[to] === from) return -1;
  return 0;
}

// ─── audio ────────────────────────────────────────────────────────────────────

function audioNow() {
  if (isMuted()) return null;
  const audio = getAudioContext();
  if (audio.state === "suspended") void audio.resume();
  return audio;
}

function tone(audio: AudioContext, type: OscillatorType, f0: number, f1: number, start: number, dur: number, vol: number) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, start);
  osc.frequency.exponentialRampToValueAtTime(f1, start + dur);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(vol, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(start);
  osc.stop(start + dur + 0.03);
}

/** GPS blip: a move goes onto the stack. */
function playBlip() {
  const a = audioNow();
  if (!a) return;
  tone(a, "square", 880, 880, a.currentTime, 0.08, 0.05);
}

/** Two moves erase each other. */
function playErase() {
  const a = audioNow();
  if (!a) return;
  const now = a.currentTime;
  tone(a, "square", 660, 220, now, 0.18, 0.05);
  tone(a, "square", 520, 180, now + 0.06, 0.18, 0.04);
}

/** "Route recalculated" chime. */
function playRoute() {
  const a = audioNow();
  if (!a) return;
  const now = a.currentTime;
  tone(a, "triangle", 659, 659, now, 0.15, 0.1);
  tone(a, "triangle", 988, 988, now + 0.12, 0.3, 0.1);
}

/** Short engine rev for each move driven. */
function playRev() {
  const a = audioNow();
  if (!a) return;
  tone(a, "sawtooth", 70, 140, a.currentTime, 0.35, 0.05);
}

// ─── scene ────────────────────────────────────────────────────────────────────

export function SimplifyRouteScene({ snapshot }: { snapshot: Snapshot<SimplifyRouteState> }) {
  const { input, phase, index, stack, keptIdx, cancelled, drive } = snapshot.state;
  const stepKey = `${phase}-${index}-${drive}`;
  const simplifying = phase === "init" || phase === "push" || phase === "cancel";
  const driving = phase === "drive";
  const finished = phase === "finish";

  const mood: Mood = simplifying ? "confused" : finished ? "happy" : "determined";

  // ── which move the car is making and how the road bends for it ──
  const dir = driving ? (stack[drive!] as Dir) : null;
  const curve: Turn = driving ? turnBetween(stack[drive! - 1], stack[drive!]) : 0;
  const travel = driving ? drive! + 1 : finished ? stack.length + 1 : 0;
  // the finish creeps closer with each move driven
  const finishNear = finished ? 1 : driving ? ((drive! + 1) / (stack.length + 1)) * 0.85 : 0;
  const heading = driving ? stack[drive!] : finished ? stack[stack.length - 1] : null;

  const car: [number, number] = driving ? position(stack.slice(0, drive! + 1)) : finished ? position(stack) : [0, 0];

  // ── GPS segment colors ──
  const cancelledSet = new Set(cancelled);
  const segStates: SegState[] = input.map((_, i) => {
    if (cancelledSet.has(i)) return "cancelled";
    const m = keptIdx.indexOf(i);
    if (simplifying) {
      if (index === null || i > index) return "pending";
      return i === index ? "current" : "kept";
    }
    if (finished) return "driven";
    if (driving) return m < drive! ? "driven" : m === drive ? "current" : "kept";
    return "kept";
  });

  // ── sound per step ──
  useEffect(() => {
    if (phase === "push") playBlip();
    else if (phase === "cancel") playErase();
    else if (phase === "route") playRoute();
    else if (phase === "drive") playRev();
    else if (phase === "finish") playSundayFanfare();
  }, [stepKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── one-line step note ──
  const cur = index !== null ? input[index] : null;
  const pairStart = phase === "cancel" ? cancelled[cancelled.length - 2] : null;
  const note: { text: string; tone?: "gold" | "green" | "red" | "cyan" } =
    phase === "init"
      ? { text: `${input.length} move${input.length === 1 ? "" : "s"}… which way?` }
      : phase === "push"
        ? { text: `${cur} · keep it`, tone: "cyan" }
        : phase === "cancel"
          ? { text: `${input[pairStart!]} then ${cur} · cancel out`, tone: "red" }
          : phase === "route"
            ? { text: stack.length ? `new route · ${stack.length} move${stack.length === 1 ? "" : "s"}` : "no moves needed", tone: "gold" }
            : phase === "drive"
              ? { text: curve === 0 ? `straight ${NAMES[dir!]}` : `turn ${curve < 0 ? "left" : "right"} · ${NAMES[dir!]}`, tone: "gold" }
              : { text: "arrived!", tone: "green" };

  const gpsTitle = phase === "init" ? "ROUTE ?" : simplifying ? "RECALCULATING" : phase === "route" ? "NEW ROUTE" : driving ? "DRIVING" : "ARRIVED";

  return (
    <div className="scene">
      <div className={styles.wrap}>
        {/* header */}
        <div className={styles.header}>
          <span className={styles.brand}>SIMPLIFY·ROUTE</span>
          <div className={styles.odo}>
            <span className={styles.odoLabel}>moves</span>
            <span className={styles.odoVal}>
              {input.length}
              <span className={styles.odoArrow}>›</span>
              {simplifying ? "?" : stack.length}
            </span>
          </div>
        </div>

        <div className={styles.cockpit}>
          {/* windshield */}
          <div className={styles.windshield}>
            <Road curve={curve} travel={travel} sign={dir ? { dir, turn: curve } : null} finish={finishNear} />

            {/* rear-view mirror */}
            <div className={styles.mirrorStem} />
            <div className={styles.mirror}>
              <div className={styles.mirrorGlass}>
                <DriverFace mood={mood} px={3} />
                {mood === "confused" && (
                  <span className={styles.mirrorQ}>
                    <QuestionMark px={2} />
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* dashboard */}
          <div className={styles.dash}>
            <div className={styles.gps}>
              <div className={cx(styles.gpsTitle, simplifying && phase !== "init" && styles.gpsBusy, finished && styles.gpsDone)}>
                {gpsTitle}
              </div>
              <div className={styles.gpsScreen}>
                <div className={styles.gpsFill}>
                  <Gps input={input} segStates={segStates} car={car} carMs={driving ? 520 : 0} />
                </div>
              </div>
            </div>

            <div className={styles.wheelSlot} />

            <div className={styles.info}>
              <div className={styles.compass}>
                <span className={styles.compassLabel}>heading</span>
                <span className={styles.compassVal}>
                  {heading ? (
                    <>
                      <Arrow dir={heading as Dir} px={2} />
                      {heading}
                    </>
                  ) : (
                    "--"
                  )}
                </span>
              </div>
              <div
                className={cx(
                  styles.note,
                  note.tone === "gold" && styles.noteGold,
                  note.tone === "green" && styles.noteGreen,
                  note.tone === "red" && styles.noteRed,
                  note.tone === "cyan" && styles.noteCyan,
                )}
              >
                {note.text || " "}
              </div>
            </div>

            <div className={styles.wheel} style={{ transform: `translateX(-50%) rotate(${curve * 28}deg)` }}>
              <SteeringWheel px={3} />
            </div>
          </div>
        </div>

        {/* route tapes: the original moves and the stack */}
        <div className={styles.tapes}>
          <div className={styles.tape}>
            <span className={styles.tapeLabel}>route</span>
            <div className={styles.chips}>
              {input.length === 0 && <span className={styles.empty}>empty</span>}
              {input.map((d, i) => {
                const isCancelled = cancelledSet.has(i);
                const isCurrent = simplifying && i === index;
                const seen = !simplifying || (index !== null && i <= index);
                return (
                  <span
                    key={i}
                    className={cx(
                      styles.chip,
                      !seen && styles.chipPending,
                      seen && !isCancelled && styles.chipKept,
                      isCancelled && styles.chipCancelled,
                      isCurrent && styles.chipCurrent,
                    )}
                  >
                    <span className={styles.chipIdx}>{i}</span>
                    <Arrow dir={d as Dir} px={2} color={isCancelled ? "#7a2430" : undefined} />
                    <span className={styles.chipDir}>{d}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className={styles.tape}>
            <span className={styles.tapeLabel}>stack</span>
            <div className={styles.chips}>
              {stack.length === 0 && <span className={styles.empty}>{phase === "init" ? "empty" : "[ ]"}</span>}
              {stack.map((d, k) => (
                <span
                  key={k}
                  className={cx(
                    styles.chip,
                    styles.chipStack,
                    (driving && k < drive!) || finished ? styles.chipDriven : null,
                    driving && k === drive && styles.chipCurrent,
                  )}
                >
                  <Arrow dir={d as Dir} px={2} />
                  <span className={styles.chipDir}>{d}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* status */}
        <div className={styles.status}>
          <span className={styles.statusLabel}>{snapshot.label ?? "init"}</span>
          <span className={styles.statusText}>
            {simplifying
              ? `i = ${index ?? "–"} · dir = ${cur ?? "–"} · stack = [${stack.join(", ")}]`
              : `[${stack.map((s) => `"${s}"`).join(", ")}]`}
          </span>
        </div>
      </div>
    </div>
  );
}
