import type { Connection, PlacedGate, Puzzle } from "./types";
import { gateInputs } from "./gates";

export type ValidationResult = {
  okToRun: boolean;
  errors: string[];
  missingPorts: string[]; // portIds that must be connected (for highlighting)
  outputsConnected: boolean;
  allGatesUsed: boolean;
};

export function validateBeforeRun(args: {
  puzzle: Puzzle;
  placed: PlacedGate[];
  connections: Connection[];
}): ValidationResult {
  const { puzzle, placed, connections } = args;

  const errors: string[] = [];
  const missingPorts: string[] = [];

  // ---- All gates used ----
  const usedTrayIds = new Set(placed.map((g) => g.trayId));
  const allGatesUsed = puzzle.tray.every((t) => usedTrayIds.has(t.id));
  if (!allGatesUsed) errors.push("Place all tools from the tray.");

  // Map toPortId -> fromPortId
  const toFrom = new Map<string, string>();
  for (const c of connections) toFrom.set(c.to.portId, c.from.portId);

  // ---- Gate inputs connected (kind-specific) ----
  for (const g of placed) {
    const ins = gateInputs(g.kind);
    for (const inputName of ins) {
      const inPortId = `gate:${g.instanceId}:${inputName}`;
      if (!toFrom.has(inPortId)) missingPorts.push(inPortId);
    }
  }
  if (missingPorts.length > 0) errors.push("Connect all required gate inputs.");

  // ---- Outputs connected ----
  let outputsConnected = true;
  for (const o of puzzle.outputs) {
    const outPortId = `out:${o.id}`;
    if (!toFrom.has(outPortId)) outputsConnected = false;
  }
  if (!outputsConnected) errors.push("Connect all outputs to something.");

  const okToRun = errors.length === 0;

  return { okToRun, errors, missingPorts, outputsConnected, allGatesUsed };
}
