import type { GateKind } from "./types";

export function gateInputs(kind: GateKind): string[] {
  switch (kind) {
    case "INVERT":
      return ["in0"];
    case "MIX":     // AND
      return ["in0", "in1"];
    case "XOR":
      return ["in0", "in1"];
    case "OR":  // now OR
      return ["in0", "in1"];
    default:
      return ["in0", "in1"];
  }
}

export function evalGate(
  kind: GateKind,
  inputs: Record<string, boolean | undefined>
): boolean | undefined {
  const a = inputs["in0"];
  const b = inputs["in1"];

  switch (kind) {
    case "INVERT":
      return a === undefined ? undefined : !a;

    case "MIX": // AND
      if (a === false || b === false) return false;
      if (a === true && b === true) return true;
      return undefined;

    case "XOR":
      if (a === undefined || b === undefined) return undefined;
      return a !== b;

    case "OR": // OR
        console.log("Evaluating OR gate with inputs:", a, b);
      if (a === true || b === true) return true;
      if (a === false && b === false) return false;
      return undefined;

    default:
      return undefined;
  }
}
