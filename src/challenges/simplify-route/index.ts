import { runAndTrace } from "@framework";
import type { Challenge, Trace } from "@framework";
import { SimplifyRoute, type SimplifyRouteInput, type SimplifyRouteState } from "./algorithm";
import { SimplifyRouteScene } from "./scene";
import { customInputs } from "./debug-inputs";

export const challenge: Challenge<SimplifyRouteInput, SimplifyRouteState> = {
  meta: {
    slug: "simplify-route",
    title: "Simplify Route",
    description: "Cancel out moves that undo each other (N then S, E then W) to find the shortest set of directions to the same destination.",
  },
  customInputs,
  Algorithm: SimplifyRoute,
  Scene: SimplifyRouteScene,
};

function firstInput(): SimplifyRouteInput {
  const first = Object.values(customInputs)[0];
  if (!first) throw new Error("simplify-route: no customInputs defined");
  return first.input;
}

export function runDefault(): Trace<SimplifyRouteState> {
  return runAndTrace(SimplifyRoute, firstInput());
}

export { SimplifyRoute, SimplifyRouteScene, customInputs };
export type { SimplifyRouteInput, SimplifyRouteState };
