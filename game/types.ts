export type Signal = boolean;

export type GateKind = "MIX" | "INVERT" | "XOR" | "OR";

export type Colour = "blue" | "yellow" | "red" | "green";


export type Puzzle = {
  id: string; // e.g. "2025-12-24"
  title: string;
  inputs: { id: string; label: string; value: Signal }[];
  outputs: { id: string; label: string; target: Signal }[];
  tray: { id: string; kind: GateKind; label: string }[]; // must-use list
};

export type PlacedGate = {
  instanceId: string; // unique on board
  trayId: string; // which tray item it came from
  kind: GateKind;
  label: string;
  x: number;
  y: number;
};

// --- Wiring types ---

export type PortKind = "sourceOut" | "gateIn" | "gateOut" | "outputIn";

export type PortRef = {
  portId: string; // unique, like "src:A" or "gate:<id>:in0"
  kind: PortKind;
};

export type Connection = {
  id: string;
  from: PortRef; // must be an output port
  to: PortRef; // must be an input port
};

// --- Simulation output ---

export type SignalMap = Record<string, boolean | undefined>; // key: portId
