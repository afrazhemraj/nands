import type { Connection, PlacedGate, SignalMap } from "./types";
import { evalGate, gateInputs } from "./gates";

type Inputs = { id: string; value: boolean }[];
type Outputs = { id: string; target: boolean }[];

function fromForTo(connections: Connection[]) {
  const map = new Map<string, string>(); // toPortId -> fromPortId
  for (const c of connections) map.set(c.to.portId, c.from.portId);
  return map;
}

export function simulateOnce(args: {
  inputs: Inputs;
  outputs: Outputs;
  placed: PlacedGate[];
  connections: Connection[];
}): { signals: SignalMap; outputNow: Record<string, boolean | undefined> } {
  const { inputs, outputs, placed, connections } = args;

  const toFrom = fromForTo(connections);

  const signals: SignalMap = {};

  // Seed source output ports
  for (const inp of inputs) {
    signals[`src:${inp.id}`] = inp.value;
  }

  // Quick lookup for gates
  const gateByOut = new Map<string, PlacedGate>();
  const gateById = new Map<string, PlacedGate>();
  for (const g of placed) {
    gateById.set(g.instanceId, g);
    gateByOut.set(`gate:${g.instanceId}:out`, g);
  }

  const visiting = new Set<string>();

  function resolvePort(portId: string): boolean | undefined {
    if (signals[portId] !== undefined || portId in signals) return signals[portId];
    if (visiting.has(portId)) return undefined; // cycle -> undefined
    visiting.add(portId);

    let val: boolean | undefined = undefined;

    // If this port is an input port (gateIn/outputIn), follow its incoming wire
    const upstream = toFrom.get(portId);
    if (upstream) {
      val = resolvePort(upstream);
      signals[portId] = val;
      visiting.delete(portId);
      return val;
    }

    // If this port is a gate output, compute it from its inputs
    const gate = gateByOut.get(portId);
    if (gate) {
      const inKeys = gateInputs(gate.kind);
      const inVals: Record<string, boolean | undefined> = {};
      for (const k of inKeys) {
        const inPortId = `gate:${gate.instanceId}:${k}`;
        // gate input may or may not be connected
        const src = toFrom.get(inPortId);
        inVals[k] = src ? resolvePort(src) : undefined;
        signals[inPortId] = inVals[k];
      }

      val = evalGate(gate.kind, inVals);
      signals[portId] = val;
      visiting.delete(portId);
      return val;
    }

    // Unknown/unconnected port
    signals[portId] = undefined;
    visiting.delete(portId);
    return undefined;
  }

  // Resolve outputs (and store their "now" values)
  const outputNow: Record<string, boolean | undefined> = {};
  for (const o of outputs) {
    const outIn = `out:${o.id}`;
    const src = toFrom.get(outIn);
    const now = src ? resolvePort(src) : undefined;
    signals[outIn] = now;
    outputNow[o.id] = now;
  }

  return { signals, outputNow };
}
