import type { Puzzle } from "./types";

/**
 * Notes:
 * - "OR" is your OR gate (per your earlier change).
 * - "MIX" is AND.
 */

export const samplePuzzles: Puzzle[] = [
  {
    id: "demo-1",
    title: "Warmup: One light",
    inputs: [
      { id: "A", label: "A", value: true },
      { id: "B", label: "B", value: false },
    ],
    outputs: [{ id: "OUT", label: "OUT", target: true }],
    tray: [
      { id: "t1", kind: "XOR", label: "XOR" },
      { id: "t2", kind: "INVERT", label: "NOT" },
      { id: "t3", kind: "OR", label: "OR" },
    ],
  },

  {
    id: "demo-2",
    title: "Two lights: split the logic",
    inputs: [
      { id: "A", label: "A", value: true },
      { id: "B", label: "B", value: true },
      { id: "C", label: "C", value: false },
    ],
    outputs: [
      { id: "O1", label: "O1", target: false },
      { id: "O2", label: "O2", target: true },
    ],
    tray: [
      { id: "t1", kind: "MIX", label: "AND" },
      { id: "t2", kind: "INVERT", label: "NOT" },
      { id: "t3", kind: "XOR", label: "XOR" },
      { id: "t4", kind: "OR", label: "OR" },
    ],
  },

  {
    id: "demo-3",
    title: "Use everything (5 pieces)",
    inputs: [
      { id: "A", label: "A", value: false },
      { id: "B", label: "B", value: false },
      { id: "C", label: "C", value: true },
    ],
    outputs: [
      { id: "O1", label: "O1", target: true },
      { id: "O2", label: "O2", target: false },
    ],
    tray: [
      { id: "t1", kind: "MIX", label: "AND-1" },
      { id: "t2", kind: "XOR", label: "XOR" },
      { id: "t3", kind: "OR", label: "OR" },
      { id: "t4", kind: "INVERT", label: "NOT" },
      { id: "t5", kind: "MIX", label: "AND-2" },
    ],
  },

    {
    id: "demo-4",
    title: "Use everything (5 pieces)",
    inputs: [
      { id: "A", label: "A", value: false },
      { id: "B", label: "B", value: false },
      { id: "C", label: "C", value: true },
      { id: "D", label: "D", value: true },
    ],
    outputs: [
      { id: "O1", label: "O1", target: true },
      { id: "O2", label: "O2", target: false },
      { id: "O3", label: "O3", target: false },
    ],
    tray: [
      { id: "t1", kind: "MIX", label: "AND" },
      { id: "t2", kind: "MIX", label: "AND" },
      { id: "t3", kind: "XOR", label: "XOR" },
      { id: "t4", kind: "OR", label: "OR" },
      { id: "t5", kind: "OR", label: "OR" },
      { id: "t6", kind: "INVERT", label: "NOT" },
      { id: "t7", kind: "INVERT", label: "NOT" },
      { id: "t8", kind: "INVERT", label: "NOT" },
    ],
  },
];

export function getPuzzleById(id: string): Puzzle {
  const p = samplePuzzles.find((x) => x.id === id);
  return p ?? samplePuzzles[0];
}
