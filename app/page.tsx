"use client";

import { useMemo, useState } from "react";
import type { Connection, PlacedGate, PortRef, SignalMap } from "@/game/types";
import { getPuzzleById } from "@/game/samplePuzzles";
import { simulateOnce } from "@/game/simulate";
import { validateBeforeRun } from "@/game/validate";
import InputsPanel from "@/components/InputsPanel";
import TrayPanel from "@/components/TrayPanel";
import OutputsPanel from "@/components/OutputsPanel";
import Workspace from "@/components/Workspace";

export default function Home() {
  const puzzle = useMemo(() => getPuzzleById("demo-4"), []);

  const [placed, setPlaced] = useState<PlacedGate[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);

  const [signals, setSignals] = useState<SignalMap | undefined>(undefined);
  const [currentOutputs, setCurrentOutputs] = useState<Record<string, boolean | undefined> | undefined>(undefined);

  const usedTrayIds = new Set(placed.map((p) => p.trayId));
  const allUsed = puzzle.tray.every((t) => usedTrayIds.has(t.id));

  const validation = validateBeforeRun({ puzzle, placed, connections });
  const canRun = validation.okToRun;

  function clearSim() {
    setSignals(undefined);
    setCurrentOutputs(undefined);
  }

  function placeFromTray(trayId: string) {
    const item = puzzle.tray.find((t) => t.id === trayId);
    if (!item) return;
    if (usedTrayIds.has(trayId)) return;

    const instanceId = crypto.randomUUID();

    setPlaced((prev) => [
      ...prev,
      { instanceId, trayId, kind: item.kind, label: item.label, x: 320, y: 180 },
    ]);

    clearSim();
  }

  function moveGate(instanceId: string, x: number, y: number) {
    setPlaced((prev) => prev.map((g) => (g.instanceId === instanceId ? { ...g, x, y } : g)));
    // moving gates doesn't change logic, but keeps visuals accurate
    // (signals are portId-based; still fine) — you can leave sim as-is or clear it.
  }

  function addConnection(from: PortRef, to: PortRef) {
    setConnections((prev) => {
      if (prev.some((c) => c.from.portId === from.portId && c.to.portId === to.portId)) return prev;
      return [...prev, { id: crypto.randomUUID(), from, to }];
    });
    clearSim();
  }

  function removeConnection(connectionId: string) {
    setConnections((prev) => prev.filter((c) => c.id !== connectionId));
    clearSim();
  }

  function reset() {
    setPlaced([]);
    setConnections([]);
    clearSim();
  }

  function run() {
    if (!canRun) return;

    const { signals, outputNow } = simulateOnce({
      inputs: puzzle.inputs.map((i) => ({ id: i.id, value: i.value })),
      outputs: puzzle.outputs.map((o) => ({ id: o.id, target: o.target })),
      placed,
      connections,
    });

    setSignals(signals);
    setCurrentOutputs(outputNow);
  }

  const solved =
    currentOutputs &&
    puzzle.outputs.every((o) => currentOutputs[o.id] !== undefined && currentOutputs[o.id] === o.target);

  return (
    <main className="min-h-screen p-4">
      <header className="mb-4 flex items-end justify-between gap-4">
        <div>
          <div className="text-sm opacity-70">Daily Puzzle • {puzzle.id}</div>
          <h1 className="text-2xl font-semibold">{puzzle.title}</h1>
        </div>

        <div className="flex items-center gap-2">
          {solved && (
            <div className="rounded-lg border px-3 py-2 text-sm font-semibold">
              ✅ Solved
            </div>
          )}
          <button className="rounded-lg border px-3 py-2 text-sm" onClick={reset}>
            Reset
          </button>
          <button
            className="rounded-lg bg-black px-3 py-2 text-sm text-white disabled:opacity-50"
            disabled={!canRun}
            onClick={run}
            title={!canRun ? validation.errors.join(" ") : "Run simulation"}
          >
            Run
          </button>
        </div>
      </header>

      <div className="grid grid-cols-[280px_1fr_280px] gap-4">
        <aside className="flex flex-col gap-4">
          <InputsPanel inputs={puzzle.inputs} />
          <TrayPanel tray={puzzle.tray} usedTrayIds={usedTrayIds} onPlace={placeFromTray} />

          {!canRun && validation.errors.length > 0 && (
            <div className="rounded-xl border p-3 text-sm">
              <div className="mb-1 font-medium">To run:</div>
              <ul className="list-disc pl-5 space-y-1">
                {validation.errors.map((e, idx) => (
                  <li key={idx}>{e}</li>
                ))}
              </ul>
              <div className="mt-2 text-xs opacity-70">
                Missing required inputs are highlighted in orange on the board.
              </div>
            </div>
          )}
        </aside>

        <section className="rounded-xl border bg-white">
          <Workspace
            placed={placed}
            onMoveGate={moveGate}
            inputs={puzzle.inputs}
            outputs={puzzle.outputs}
            connections={connections}
            onAddConnection={addConnection}
            onRemoveConnection={removeConnection}
            signals={signals}
            missingPorts={validation.missingPorts}
          />
        </section>

        <aside className="flex flex-col gap-4">
          <OutputsPanel outputs={puzzle.outputs} allUsed={allUsed} current={currentOutputs} />
          <div className="rounded-xl border p-3 text-sm">
            <div className="mb-1 font-medium">Rule</div>
            Use all provided components to solve today’s target.
            <div className="mt-2 text-xs opacity-70">
              Click a wire to delete it.
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
