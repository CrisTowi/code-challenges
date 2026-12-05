import { TracedAlgorithm } from "@framework";

export interface SimplifyRouteInput {
  input: string[]
}

export interface SimplifyRouteState {
  input: string[]
}

export class SimplifyRoute extends TracedAlgorithm<SimplifyRouteInput, SimplifyRouteState> {
  protected initialState(input: SimplifyRouteInput): SimplifyRouteState {
    return {
      input: input.input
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
      } else if (oppositeDir !== top) {
        stack.push(top);
        stack.push(dir);
      } else {
        console.log('popping', top);
      }
    }

    return stack;
  }
}
