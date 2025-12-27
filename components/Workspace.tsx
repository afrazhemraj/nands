"use client";

import { useMemo, useRef, useState } from "react";
import type {
  Connection,
  PlacedGate,
  PortKind,
  PortRef,
  SignalMap,
} from "@/game/types";
import { GRID, snap, clamp } from "@/game/grid";
import { gateInputs } from "@/game/gates";

const VIEW_W = 900;
const VIEW_H = 600;

// --- Visual sizing (all circular) ---
const GATE_R = 34; // radius of gate token
const IO_R = 26; // radius of input/output nodes
const IO_GAP = 22;

const LEFT_X = 40;
const RIGHT_X = VIEW_W - 40;

const PORT_R = 6;
const HIT_R = 16;

type Point = { x: number; y: number };

type Port = {
  portId: string;
  kind: PortKind;
  x: number;
  y: number;
  label?: string;
};

function dist(a: Point, b: Point) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function clientToSvg(svgEl: SVGSVGElement, clientX: number, clientY: number) {
  const pt = svgEl.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;

  const ctm = svgEl.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };

  const res = pt.matrixTransform(ctm.inverse());
  return { x: res.x, y: res.y };
}

function isOutputPort(kind: PortKind) {
  return kind === "sourceOut" || kind === "gateOut";
}
function isInputPort(kind: PortKind) {
  return kind === "gateIn" || kind === "outputIn";
}
function isValidPair(from: PortKind, to: PortKind) {
  return isOutputPort(from) && isInputPort(to);
}

function wirePath(from: Point, to: Point) {
  const dx = Math.max(60, Math.abs(to.x - from.x) * 0.35);
  const c1 = { x: from.x + dx, y: from.y };
  const c2 = { x: to.x - dx, y: to.y };
  return `M ${from.x} ${from.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${to.x} ${to.y}`;
}

function signalStroke(v: boolean | undefined) {
  if (v === true) return "rgba(34,197,94,0.9)";
  if (v === false) return "rgba(239,68,68,0.9)";
  return "rgba(0,0,0,0.35)";
}

function inputColourFromId(id: string) {
  const palette = [
    "rgba(59,130,246,0.95)", // blue
    "rgba(245,158,11,0.95)", // amber
    "rgba(244,63,94,0.95)", // rose
    "rgba(34,197,94,0.95)", // green
    "rgba(168,85,247,0.95)", // purple
    "rgba(20,184,166,0.95)", // teal
  ];
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

function gateIcon(kind: PlacedGate["kind"]) {
  switch (kind) {
    case "MIX":
      return "+"; // AND
    case "OR":
      return "∨"; // OR (your repurposed SWITCH)
    case "XOR":
      return "≠";
    case "INVERT":
      return "!";
    default:
      return "?";
  }
}

// --- NEW: helpers for "no same-source twice into same gate" ---
function gateInstanceFromPortId(portId: string): string | null {
  if (!portId.startsWith("gate:")) return null;
  const parts = portId.split(":"); // ["gate", "<instanceId>", "<name>"]
  return parts.length >= 3 ? parts[1] : null;
}
function isGateInputPortId(portId: string) {
  return portId.startsWith("gate:") && !portId.endsWith(":out");
}

export default function Workspace({
  placed,
  onMoveGate,
  inputs,
  outputs,
  connections,
  onAddConnection,
  onRemoveConnection,
  signals,
  missingPorts,
}: {
  placed: PlacedGate[];
  onMoveGate: (instanceId: string, x: number, y: number) => void;
  inputs: { id: string; label: string; value: boolean }[];
  outputs: { id: string; label: string; target: boolean }[];
  connections: Connection[];
  onAddConnection: (from: PortRef, to: PortRef) => void;
  onRemoveConnection: (connectionId: string) => void;
  signals?: SignalMap;
  missingPorts?: string[];
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [dragGate, setDragGate] = useState<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const [dragWire, setDragWire] = useState<{
    from: Port;
    toPoint: Point;
  } | null>(null);

  const missingSet = useMemo(
    () => new Set(missingPorts ?? []),
    [missingPorts]
  );

  const placedById = useMemo(() => {
    const m = new Map<string, PlacedGate>();
    placed.forEach((g) => m.set(g.instanceId, g));
    return m;
  }, [placed]);

  // Ports
  const ports: Port[] = useMemo(() => {
    const all: Port[] = [];

    // Sources
    inputs.forEach((s, i) => {
      const cx = LEFT_X;
      const cy = 70 + i * (IO_R * 2 + IO_GAP);
      all.push({
        portId: `src:${s.id}`,
        kind: "sourceOut",
        x: cx + IO_R,
        y: cy,
      });
    });

    // Outputs
    outputs.forEach((o, i) => {
      const cx = RIGHT_X;
      const cy = 70 + i * (IO_R * 2 + IO_GAP);
      all.push({
        portId: `out:${o.id}`,
        kind: "outputIn",
        x: cx - IO_R,
        y: cy,
      });
    });

    // Gates
    placed.forEach((g) => {
      const ins = gateInputs(g.kind);
      const cx = g.x;
      const cy = g.y;

      let ys: number[] = [];
      if (ins.length === 1) ys = [cy];
      else if (ins.length === 2) ys = [cy - 12, cy + 12];
      else ys = [cy - 16, cy, cy + 16];

      ins.forEach((name, idx) => {
        all.push({
          portId: `gate:${g.instanceId}:${name}`,
          kind: "gateIn",
          x: cx - GATE_R,
          y: ys[idx] ?? cy,
        });
      });

      all.push({
        portId: `gate:${g.instanceId}:out`,
        kind: "gateOut",
        x: cx + GATE_R,
        y: cy,
      });
    });

    return all;
  }, [inputs, outputs, placed]);

  const portById = useMemo(() => {
    const m = new Map<string, Port>();
    ports.forEach((p) => m.set(p.portId, p));
    return m;
  }, [ports]);

  // One wire into each input port
  const usedInputPorts = useMemo(() => {
    const s = new Set<string>();
    connections.forEach((c) => s.add(c.to.portId));
    return s;
  }, [connections]);

  // Gate outputs cannot fan out
  const usedGateOutPorts = useMemo(() => {
    const s = new Set<string>();
    for (const c of connections) {
      if (c.from.kind === "gateOut") s.add(c.from.portId);
    }
    return s;
  }, [connections]);

  // ---------------- Gate dragging ----------------

  function onGatePointerDown(e: React.PointerEvent, id: string) {
    if (dragWire) return;

    const svg = svgRef.current;
    if (!svg) return;
    svg.setPointerCapture(e.pointerId);

    const g = placedById.get(id);
    if (!g) return;

    const p = clientToSvg(svg, e.clientX, e.clientY);
    setDragGate({ id, offsetX: p.x - g.x, offsetY: p.y - g.y });

    e.preventDefault();
  }

  function onGatePointerMove(e: React.PointerEvent) {
    if (!dragGate) return;
    const svg = svgRef.current;
    if (!svg) return;

    const p = clientToSvg(svg, e.clientX, e.clientY);

    let x = p.x - dragGate.offsetX;
    let y = p.y - dragGate.offsetY;

    x = clamp(x, GATE_R, VIEW_W - GATE_R);
    y = clamp(y, GATE_R, VIEW_H - GATE_R);

    onMoveGate(dragGate.id, x, y);
  }

  function onGatePointerUp() {
    if (!dragGate) return;

    const g = placedById.get(dragGate.id);
    if (!g) {
      setDragGate(null);
      return;
    }

    let x = snap(g.x);
    let y = snap(g.y);

    x = clamp(x, GATE_R, VIEW_W - GATE_R);
    y = clamp(y, GATE_R, VIEW_H - GATE_R);

    onMoveGate(dragGate.id, x, y);
    setDragGate(null);
  }

  // ---------------- Wiring ----------------

  function onPortPointerDown(e: React.PointerEvent, portId: string) {
    const svg = svgRef.current;
    if (!svg) return;

    const p = portById.get(portId);
    if (!p) return;

    if (!isOutputPort(p.kind)) return;

    // gate outputs cannot fan out
    if (p.kind === "gateOut" && usedGateOutPorts.has(p.portId)) return;

    svg.setPointerCapture(e.pointerId);

    const cur = clientToSvg(svg, e.clientX, e.clientY);
    setDragWire({ from: p, toPoint: cur });

    e.stopPropagation();
    e.preventDefault();
  }

  function onWirePointerMove(e: React.PointerEvent) {
    if (!dragWire) return;
    const svg = svgRef.current;
    if (!svg) return;

    const cur = clientToSvg(svg, e.clientX, e.clientY);
    setDragWire((prev) => (prev ? { ...prev, toPoint: cur } : prev));
  }

  function findNearestValidTarget(point: Point, from: Port): Port | null {
    let best: { p: Port; d: number } | null = null;

    for (const p of ports) {
      if (!isInputPort(p.kind)) continue;
      if (!isValidPair(from.kind, p.kind)) continue;

      // one wire into each input port
      if (usedInputPorts.has(p.portId)) continue;

      // ✅ NEW RULE: prevent the same source feeding multiple inputs of the SAME gate
      if (p.kind === "gateIn") {
        const targetGateId = gateInstanceFromPortId(p.portId);
        if (targetGateId) {
          const alreadyUsedOnThisGate = connections.some((c) => {
            if (!isGateInputPortId(c.to.portId)) return false;
            const gId = gateInstanceFromPortId(c.to.portId);
            return gId === targetGateId && c.from.portId === from.portId;
          });
          if (alreadyUsedOnThisGate) continue;
        }
      }

      const d = dist(point, { x: p.x, y: p.y });
      if (d > HIT_R) continue;

      if (!best || d < best.d) best = { p, d };
    }

    return best ? best.p : null;
  }

  function onWirePointerUp() {
    if (!dragWire) return;

    const target = findNearestValidTarget(dragWire.toPoint, dragWire.from);
    if (target) {
      onAddConnection(
        { portId: dragWire.from.portId, kind: dragWire.from.kind },
        { portId: target.portId, kind: target.kind }
      );
    }

    setDragWire(null);
  }

  // ---------------- Render helpers ----------------

  function renderPortCircle(p: Port) {
    const isInput = isInputPort(p.kind);

    const blockedInput = isInput && usedInputPorts.has(p.portId);
    const blockedGateOut =
      p.kind === "gateOut" && usedGateOutPorts.has(p.portId);

    const sig = signals?.[p.portId];
    const isMissing = missingSet.has(p.portId);

    const disabled = blockedInput || blockedGateOut;

    const stroke = isMissing
      ? "rgba(245,158,11,0.95)" // orange required-missing
      : disabled
      ? "rgba(0,0,0,0.15)"
      : signalStroke(sig);

    const strokeWidth = isMissing ? 3 : 1;

    return (
      <g key={p.portId}>
        <circle
          cx={p.x}
          cy={p.y}
          r={PORT_R}
          fill={disabled ? "rgba(0,0,0,0.10)" : "white"}
          stroke={stroke}
          strokeWidth={strokeWidth}
          style={{
            cursor: !disabled && isOutputPort(p.kind) ? "crosshair" : "default",
            touchAction: "none",
          }}
          onPointerDown={(e) => {
            if (disabled) return;
            onPortPointerDown(e, p.portId);
          }}
        />
      </g>
    );
  }

  return (
    <div className="h-[70vh] w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="h-full w-full"
        onPointerMove={(e) => {
          onGatePointerMove(e);
          onWirePointerMove(e);
        }}
        onPointerUp={() => {
          onGatePointerUp();
          onWirePointerUp();
        }}
        style={{ touchAction: "none" }}
      >
        <defs>
          <pattern
            id="grid"
            width={GRID}
            height={GRID}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${GRID} 0 L 0 0 0 ${GRID}`}
              fill="none"
              stroke="rgba(0,0,0,0.08)"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="url(#grid)" />

        {/* Inputs: colored circles with green/red outline */}
        {inputs.map((s, i) => {
          const cx = LEFT_X;
          const cy = 70 + i * (IO_R * 2 + IO_GAP);
          const outline = s.value
            ? "rgba(34,197,94,0.95)"
            : "rgba(239,68,68,0.95)";
          return (
            <g key={s.id}>
              <circle
                cx={cx}
                cy={cy}
                r={IO_R}
                fill={inputColourFromId(s.id)}
                stroke={outline}
                strokeWidth={4}
              />
              <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="white"
              >
                {s.label}
              </text>
            </g>
          );
        })}

        {/* Outputs: neutral circles with ring indicating target */}
        {outputs.map((o, i) => {
          const cx = RIGHT_X;
          const cy = 70 + i * (IO_R * 2 + IO_GAP);
          const ring = o.target
            ? "rgba(34,197,94,0.95)"
            : "rgba(239,68,68,0.95)";
          return (
            <g key={o.id}>
              <circle
                cx={cx}
                cy={cy}
                r={IO_R}
                fill="white"
                stroke="rgba(0,0,0,0.25)"
                strokeWidth={2}
              />
              <circle
                cx={cx}
                cy={cy}
                r={IO_R + 4}
                fill="none"
                stroke={ring}
                strokeWidth={3}
                opacity={0.9}
              />
              <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
              >
                {o.label}
              </text>
            </g>
          );
        })}

        {/* Wires */}
        <g>
          {connections.map((c) => {
            const from = portById.get(c.from.portId);
            const to = portById.get(c.to.portId);
            if (!from || !to) return null;

            const v = signals?.[from.portId];
            return (
              <path
                key={c.id}
                d={wirePath({ x: from.x, y: from.y }, { x: to.x, y: to.y })}
                fill="none"
                stroke={signalStroke(v)}
                strokeWidth={3}
                strokeLinecap="round"
                onClick={() => onRemoveConnection(c.id)}
                style={{ cursor: "pointer" }}
              />
            );
          })}

          {dragWire && (
            <path
              d={wirePath(
                { x: dragWire.from.x, y: dragWire.from.y },
                dragWire.toPoint
              )}
              fill="none"
              stroke="rgba(0,0,0,0.35)"
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray="6 6"
            />
          )}
        </g>

        {/* Gates: circular tokens with icon */}
        {placed.map((g) => {
          const cx = g.x;
          const cy = g.y;
          return (
            <g
              key={g.instanceId}
              onPointerDown={(e) => onGatePointerDown(e, g.instanceId)}
              style={{ cursor: "grab", touchAction: "none" }}
            >
              <circle
                cx={cx}
                cy={cy}
                r={GATE_R}
                fill="white"
                stroke="rgba(0,0,0,0.25)"
                strokeWidth={2}
              />
              <text
                x={cx}
                y={cy + 10}
                textAnchor="middle"
                fontSize="26"
                fontWeight="800"
              >
                {gateIcon(g.kind)}
              </text>
              <text
                x={cx}
                y={cy + 28}
                textAnchor="middle"
                fontSize="9"
                opacity="0.55"
              >
                {g.label}
              </text>
            </g>
          );
        })}

        {/* Ports on top */}
        <g>{ports.map(renderPortCircle)}</g>
      </svg>
    </div>
  );
}
