import { TracedAlgorithm } from "@framework";

export interface SimplifyRouteInput {
  input: string[]
}

export interface SimplifyRouteState {
  input: string[]
  // viz-only: start
  phase: "init" | "push" | "cancel" | "route" | "drive" | "finish";
  index: number | null;
  stack: string[];
  keptIdx: number[];
  cancelled: number[];
  drive: number | null;
  // viz-only: end
}

export class SimplifyRoute extends TracedAlgorithm<SimplifyRouteInput, SimplifyRouteState> {
  protected initialState(input: SimplifyRouteInput): SimplifyRouteState {
    return {
      input: input.input,
      // viz-only: start
      phase: "init",
      index: null,
      stack: [],
      keptIdx: [],
      cancelled: [],
      drive: null,
      // viz-only: end
    } as SimplifyRouteState;
  }

  run(): string[] {
    const dict: Record<string, string> = {
      'E': 'W',
      'W': 'E',
      'S': 'N',
      'N': 'S',
    };
    const stack: string[] = [];

    for (let i = 0; i < this.currentState.input.length; i++) {
      const top = stack.pop();
      const dir = this.currentState.input[i];
      const oppositeDir = dict[dir];

      if (top === undefined) {
        stack.push(dir);
        // viz-only: start
        this.currentState.keptIdx.push(i);
        this.currentState.phase = "push";
        // viz-only: end
      } else if (oppositeDir !== top) {
        stack.push(top);
        stack.push(dir);
        // viz-only: start
        this.currentState.keptIdx.push(i);
        this.currentState.phase = "push";
        // viz-only: end
      } else {
        console.log('popping', top);
        // viz-only: start
        this.currentState.cancelled.push(this.currentState.keptIdx.pop()!, i);
        this.currentState.phase = "cancel";
        // viz-only: end
      }

      // viz-only: start
      this.currentState.index = i;
      this.currentState.stack = [...stack];
      this.snapshot(this.currentState.phase);
      // viz-only: end
    }

    // viz-only: start
    this.currentState.index = null;
    this.currentState.phase = "route";
    this.snapshot("route");
    for (let k = 0; k < stack.length; k++) {
      this.currentState.drive = k;
      this.currentState.phase = "drive";
      this.snapshot("drive");
    }
    this.currentState.drive = null;
    this.currentState.phase = "finish";
    this.snapshot("finish");
    // viz-only: end

    return stack;
  }
}
