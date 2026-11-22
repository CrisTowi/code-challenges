import type { FindJoeysInput } from "./algorithm";

export const customInputs: Record<string, { input: FindJoeysInput; description?: string }> = {
  example1: { input: {
    mainWord: "blossom",
    words: ["flower", "bloom"]
  }},
  example2: { input: {
    mainWord: "chocolate",
    words: ["cocoa", "candy"]
  }},
  example3: { input: {
    mainWord: "cat",
    words: ["feline"]
  }},
  kangaroo: {
    input: {
      mainWord: "kangaroo",
      words: ["karo", "roo", "gang", "agro", "punch"]
    },
    description: "a full board: some words hide inside, some get knocked out",
  },
  outOfOrder: {
    input: {
      mainWord: "boxer",
      words: ["box", "rob", "ox", "bore"]
    },
    description: "the letters exist but in the wrong order",
  },
};
