import { useEffect, useRef } from "react";
import type { Snapshot } from "@framework";
import { getAudioContext, isMuted, playSundayFanfare, playFailure } from "@framework/audio";
import type { FindJoeysState } from "./algorithm";
import { GloveIcon, JoeySprite, type JoeyPose } from "./joey";
import styles from "./scene.module.css";

// ─── helpers (display only) ───────────────────────────────────────────────────

const up = (s: string) => s.toUpperCase();
const valueFor = (i: number) => ((i % 5) + 1) * 200;
const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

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

/** Springy "boing" for a jump; longer jumps rise higher and last longer. */
function playJump(tiles: number) {
  const a = audioNow();
  if (!a) return;
  const dur = Math.min(0.12 + tiles * 0.05, 0.5);
  tone(a, "sine", 240, 420 + tiles * 60, a.currentTime, dur, 0.12);
}

/** Two strikes of a ring bell to open each word. */
function playBell() {
  const a = audioNow();
  if (!a) return;
  const now = a.currentTime;
  for (const t of [0, 0.22]) {
    tone(a, "triangle", 1568, 1560, now + t, 0.5, 0.09);
    tone(a, "sine", 2350, 2340, now + t, 0.35, 0.04);
  }
}

/** Game-show "correct" chime. */
function playCorrect() {
  const a = audioNow();
  if (!a) return;
  const now = a.currentTime;
  tone(a, "triangle", 880, 880, now, 0.22, 0.12);
  tone(a, "triangle", 1318.5, 1318.5, now + 0.12, 0.4, 0.12);
}

/** Low game-show buzzer. */
function playBuzzer() {
  const a = audioNow();
  if (!a) return;
  const now = a.currentTime;
  tone(a, "sawtooth", 146, 140, now, 0.55, 0.07);
  tone(a, "square", 155, 150, now, 0.55, 0.04);
}

// ─── scene ────────────────────────────────────────────────────────────────────

export function FindJoeysScene({ snapshot }: { snapshot: Snapshot<FindJoeysState> }) {
  const { mainWord, words, phase, wordIndex, charIndex, mainIndex, matches, verdicts, result } = snapshot.state;
  const n = mainWord.length;
  const word = wordIndex !== null ? words[wordIndex] : null;
  const ch = word !== null && charIndex !== null ? word[charIndex] : null;
  const stepKey = `${phase}-${wordIndex}-${charIndex}-${mainIndex}`;

  const winnings = verdicts.reduce((sum, v, i) => (v ? sum + valueFor(i) : sum), 0);
  const joeyCount = verdicts.filter(Boolean).length;

  // ── where Joey stands: on the last tile he landed on (the search for the
  //    next letter starts one tile after it), or on the new match / past the end ──
  const lastMatch = matches.length ? matches[matches.length - 1] : null;
  const prevMatch = matches.length >= 2 ? matches[matches.length - 2] : null;
  const joeyTile: number | null =
    phase === "match" ? mainIndex
    : phase === "seek" || phase === "joey" || phase === "miss" ? lastMatch
    : null;
  // tiles covered by the jump that landed on this step
  const jumpFrom = phase === "match" ? (prevMatch ?? -1) : (lastMatch ?? -1);
  const jumpTiles = phase === "match" ? (joeyTile ?? 0) - jumpFrom : 0;

  const slotW = 84 / Math.max(n, 1);
  const joeyLeft =
    phase === "done" ? 50
    : joeyTile === null ? 4
    : joeyTile >= n ? 91
    : 8 + (joeyTile + 0.5) * slotW;

  // Size each jump by how far Joey travels, captured only when he moves so
  // re-renders on the same step don't restart or retime the arc.
  const motion = useRef({ left: joeyLeft, ms: 0, rise: 0, id: 0 });
  if (motion.current.left !== joeyLeft) {
    const dist = Math.abs(joeyLeft - motion.current.left);
    motion.current = {
      left: joeyLeft,
      ms: Math.round(Math.min(220 + dist * 7, 800)),
      rise: Math.round(Math.min(14 + dist * 1.1, 80)),
      id: motion.current.id + 1,
    };
  }
  const jumpMs = motion.current.ms;

  // ── sound per step ──
  useEffect(() => {
    if (phase === "seek" && charIndex === 0) playBell();
    else if (phase === "match") playJump(jumpTiles);
    else if (phase === "joey") playCorrect();
    else if (phase === "miss") playBuzzer();
    else if (phase === "done") (joeyCount > 0 ? playSundayFanfare : playFailure)();
  }, [stepKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Joey's pose and spot on the ring ──
  const pose: JoeyPose =
    phase === "miss" ? "sad"
    : phase === "joey" ? "cheer"
    : phase === "done" ? (joeyCount > 0 ? "win" : "sad")
    : "guard";

  // ── which word letters each tile has matched ──
  const tileHits: number[][] = Array.from({ length: n }, () => []);
  matches.forEach((mi, ci) => tileHits[mi]?.push(ci + 1));

  // ── one-line step note for the clue screen ──
  const U = (c: string | null | undefined) => (c ?? "").toUpperCase();
  const skipped = phase === "match" ? jumpTiles - 1 : 0;
  const note: { text: string; tone?: "gold" | "green" | "red" } =
    phase === "seek"
      ? { text: mainIndex! < n ? `find ${U(ch)} · from tile ${mainIndex} on` : `find ${U(ch)} · no tiles left` }
      : phase === "match"
        ? {
            text: skipped > 0 ? `${U(ch)} on tile ${mainIndex} · long jump over ${skipped}` : `${U(ch)} on tile ${mainIndex} · right next door`,
            tone: "gold",
          }
        : phase === "miss"
          ? { text: `no ${U(ch)} ahead · buzz!`, tone: "red" }
          : phase === "joey"
            ? { text: `what is ${U(word)}? correct!`, tone: "green" }
            : { text: "" };

  return (
    <div className="scene">
      <div className={styles.wrap}>
        {/* header */}
        <div className={styles.header}>
          <span className={styles.brand}>FIND·JOEYS</span>
          <div className={styles.purse}>
            <GloveIcon />
            <span className={styles.purseVal}>{money(winnings)}</span>
          </div>
        </div>

        {/* the ring: main word tiles are the canvas Joey jumps across */}
        <div className={styles.stage}>
          <div className={cx(styles.post, styles.postL)} />
          <div className={cx(styles.post, styles.postR)} />
          <div className={styles.ropes}>
            <span />
            <span />
            <span />
          </div>

          {phase === "done" ? (
            <div className={styles.final}>
              <div className={styles.finalKicker}>final answer</div>
              <div className={styles.finalTitle}>
                {result && result.length
                  ? `What ${result.length === 1 ? "is" : "are"} ${result.map(up).join(", ")}?`
                  : "What is… nothing?"}
              </div>
            </div>
          ) : (
            <div className={styles.category}>
              <span className={styles.categoryKicker}>category</span>
              <span className={styles.categoryName}>{up(mainWord) || "—"}</span>
            </div>
          )}

          {/* Joey */}
          <div
            className={styles.joey}
            style={{
              left: `${joeyLeft}%`,
              ["--jump-ms" as string]: `${jumpMs}ms`,
              ["--jump-rise" as string]: `${-motion.current.rise}px`,
            }}
          >
            <div key={motion.current.id} className={motion.current.id > 0 ? styles.jumpArc : undefined}>
              <JoeySprite pose={pose} showBaby={phase === "joey" || (phase === "done" && joeyCount > 0)} />
            </div>
          </div>

          {/* main word tiles */}
          <div className={styles.tiles} style={{ ["--n" as string]: Math.max(n, 1) }}>
            {mainWord.split("").map((c, i) => {
              const here = joeyTile === i;
              const passed = mainIndex !== null && i < mainIndex && !tileHits[i].length;
              const hit = tileHits[i].length > 0;
              return (
                <div key={i} className={cx(styles.tile, passed && styles.tilePassed, hit && styles.tileHit, here && styles.tileHere)}>
                  <span className={styles.tileIdx}>{i}</span>
                  <span className={styles.tileChar}>{up(c)}</span>
                  {hit && <span className={styles.tileHits}>{tileHits[i].join(",")}</span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* clue screen: the word being checked */}
        <div className={cx(styles.clue, phase === "joey" && styles.clueRight, phase === "miss" && styles.clueWrong)}>
          {word !== null ? (
            <>
              <div className={styles.clueKicker}>
                {up(mainWord)} for {money(valueFor(wordIndex!))}
              </div>
              <div className={styles.clueWord}>
                {word.split("").map((c, i) => {
                  const found = i < matches.length;
                  const current = i === charIndex && phase !== "joey" && !found;
                  return (
                    <span
                      key={i}
                      className={cx(
                        styles.clueChar,
                        found && styles.clueFound,
                        current && styles.clueCurrent,
                        current && phase === "miss" && styles.clueFailed,
                      )}
                    >
                      {up(c)}
                    </span>
                  );
                })}
              </div>
              <div
                className={cx(
                  styles.clueNote,
                  note.tone === "gold" && styles.noteGold,
                  note.tone === "green" && styles.noteGreen,
                  note.tone === "red" && styles.noteRed,
                )}
              >
                {note.text || "\u00a0"}
              </div>
            </>
          ) : (
            <div className={styles.clueIdle}>
              {phase === "done"
                ? `${joeyCount} of ${words.length} are joeys`
                : "answer in the form of a question"}
            </div>
          )}
        </div>

        {/* game board */}
        <div className={styles.board}>
          {words.map((w, i) => {
            const v = verdicts[i];
            const active = i === wordIndex;
            return (
              <div
                key={i}
                className={cx(styles.cell, active && styles.cellActive, v === true && styles.cellJoey, v === false && styles.cellMiss)}
              >
                {v === null && !active ? (
                  <span className={styles.cellValue}>{money(valueFor(i))}</span>
                ) : (
                  <>
                    <span className={styles.cellWord}>{up(w) || "∅"}</span>
                    <span className={styles.cellTag}>{v === true ? "✓ joey" : v === false ? "✗ no joey" : "in the ring"}</span>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* status */}
        <div className={styles.status}>
          <span className={styles.statusLabel}>{snapshot.label ?? "init"}</span>
          <span className={styles.statusText}>
            {phase === "done"
              ? `[${(result ?? []).map((r) => `"${r}"`).join(", ")}]`
              : word !== null
                ? `word = "${word}" · i = ${charIndex ?? "–"} · mainWordIndex = ${mainIndex ?? "–"}`
                : `${words.length} word${words.length === 1 ? "" : "s"} to check`}
          </span>
        </div>
      </div>
    </div>
  );
}
