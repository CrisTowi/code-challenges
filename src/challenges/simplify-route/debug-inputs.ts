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
};
