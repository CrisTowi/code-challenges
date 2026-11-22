import { TracedAlgorithm } from "@framework";

export interface FindJoeysInput {
  mainWord: string;
  words: string[];
}

export interface FindJoeysState {
  mainWord: string;
  words: string[];
  // viz-only: start
  phase: "init" | "seek" | "match" | "miss" | "joey" | "done";
  wordIndex: number | null;
  charIndex: number | null;
  mainIndex: number | null;
  matches: number[];
  verdicts: (boolean | null)[];
  result: string[] | null;
  // viz-only: end
}

export class FindJoeys extends TracedAlgorithm<FindJoeysInput, FindJoeysState> {
  protected initialState(input: FindJoeysInput): FindJoeysState {
    return {
      mainWord: input.mainWord,
      words: input.words,
      // viz-only: start
      phase: "init",
      wordIndex: null,
      charIndex: null,
      mainIndex: null,
      matches: [],
      verdicts: input.words.map(() => null),
      result: null,
      // viz-only: end
    } as FindJoeysState;
  }

  isJoey(word: string, mainWord: string): boolean {
    let mainWordIndex = 0;

    for (let i = 0; i < word.length; i++) {
      // viz-only: start
      this.currentState.charIndex = i;
      this.currentState.mainIndex = mainWordIndex;
      this.currentState.phase = "seek";
      this.snapshot("seek");
      // viz-only: end
      while (mainWordIndex < mainWord.length && mainWord[mainWordIndex] !== word[i]) {
        mainWordIndex += 1;
      }

      // viz-only: start
      this.currentState.mainIndex = mainWordIndex;
      if (mainWordIndex < mainWord.length) {
        this.currentState.matches.push(mainWordIndex);
        this.currentState.phase = "match";
        this.snapshot("match");
      }
      // viz-only: end

      if (mainWordIndex === mainWord.length) {
        // viz-only: start
        this.currentState.verdicts[this.currentState.wordIndex!] = false;
        this.currentState.phase = "miss";
        this.snapshot("miss");
        // viz-only: end
        return false;
      }

      mainWordIndex += 1;
    }

    // viz-only: start
    this.currentState.verdicts[this.currentState.wordIndex!] = true;
    this.currentState.charIndex = null;
    this.currentState.phase = "joey";
    this.snapshot("joey");
    // viz-only: end
    return true;
  }

  run(): string[] {
    const result = this.currentState.words.filter((word) => {
      // viz-only: start
      this.currentState.wordIndex = (this.currentState.wordIndex ?? -1) + 1;
      this.currentState.charIndex = null;
      this.currentState.mainIndex = null;
      this.currentState.matches = [];
      // viz-only: end
      return this.isJoey(word, this.currentState.mainWord);
    });

    // viz-only: start
    this.currentState.result = result;
    this.currentState.wordIndex = null;
    this.currentState.charIndex = null;
    this.currentState.mainIndex = null;
    this.currentState.matches = [];
    this.currentState.phase = "done";
    this.snapshot("done");
    // viz-only: end

    return result;
  }
}
