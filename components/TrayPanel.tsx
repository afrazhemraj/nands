import type { GateKind } from "@/game/types";

export default function TrayPanel({
  tray,
  usedTrayIds,
  onPlace,
}: {
  tray: { id: string; kind: GateKind; label: string }[];
  usedTrayIds: Set<string>;
  onPlace: (trayId: string) => void;
}) {
  return (
    <div className="rounded-xl border p-3">
      <div className="mb-2 font-medium">Tool Tray (Must Use All)</div>
      <div className="space-y-2">
        {tray.map(t => {
          const used = usedTrayIds.has(t.id);
          return (
            <button
              key={t.id}
              className="w-full rounded-lg border px-3 py-2 text-left text-sm disabled:opacity-50"
              disabled={used}
              onClick={() => onPlace(t.id)}
            >
              <div className="flex items-center justify-between">
                <span>{t.label}</span>
                <span className="text-xs opacity-60">{t.kind}</span>
              </div>
              <div className="text-xs opacity-60">{used ? "Placed" : "Click to place"}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
