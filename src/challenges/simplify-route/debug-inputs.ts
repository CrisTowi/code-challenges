import type { SimplifyRouteInput } from "./algorithm";

export const customInputs: Record<string, { input: SimplifyRouteInput; description?: string }> = {
  example1: { input: {
    input: ["N", "E", "W", "S", "W"]
  } as SimplifyRouteInput },
  example2: { input: {
    input: ["N", "N", "S", "E", "W", "W"]
  } as SimplifyRouteInput },
  example3: { input: {
    input: ["N", "E", "W", "S"]
  } as SimplifyRouteInput },
  example4: { input: {
    input: ["N", "E", "S", "W"]
  } as SimplifyRouteInput },
  cityErrands: {
    input: { input: ["N", "N", "E", "S", "N", "W", "E", "E", "N", "S", "S", "N", "E", "N", "W", "E", "N"] },
    description: "17 moves of popping into side streets: 7 moves remain",
  },
  mountainPass: {
    input: { input: ["E", "N", "S", "N", "E", "E", "W", "S", "E", "N", "S", "S", "W", "E", "E", "N", "N", "S"] },
    description: "zig-zag switchbacks: lots of left and right turns survive",
  },
  nestedDetours: {
    input: { input: ["N", "E", "N", "W", "E", "S", "W", "N", "E", "S", "S", "N", "W", "N", "E", "E", "S"] },
    description: "detours inside detours: cancelling one exposes the next",
  },
  lostTourist: {
    input: { input: ["N", "E", "S", "N", "W", "E", "N", "S", "W", "E", "E", "W", "S", "N", "W", "S"] },
    description: "16 moves that all undo each other: the finish was the start",
  },
  spiral: {
    input: { input: ["N", "N", "E", "E", "S", "S", "S", "W", "W", "W", "N", "N", "N", "N", "E", "E", "E", "E"] },
    description: "a long spiral with nothing to cancel: every move is driven",
  },
};
