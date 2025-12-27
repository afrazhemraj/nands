import type { Signal } from "@/game/types";

export default function OutputsPanel({
  outputs,
  allUsed,
  current,
}: {
  outputs: { id: string; label: string; target: Signal }[];
  allUsed: boolean;
  current?: Record<string, boolean | undefined>;
}) {
  return (
    <div className="rounded-xl border p-3">
      <div className="mb-2 font-medium">Targets</div>

      <div className="space-y-2">
        {outputs.map((o) => {
          const now = current?.[o.id];
          const ok = now !== undefined && now === o.target;

          return (
            <div key={o.id} className="rounded-lg border px-3 py-2">
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium">{o.label}</div>
                <div className="text-xs">
                  <span className="opacity-70">Target:</span>{" "}
                  <span className={o.target ? "text-green-700 font-semibold" : "text-red-700 font-semibold"}>
                    {o.target ? "ON" : "OFF"}
                  </span>
                </div>
              </div>

              <div className="mt-1 flex items-center justify-between text-xs">
                <div className="opacity-70">
                  Current:{" "}
                  <span className="font-semibold">
                    {now === undefined ? "—" : now ? "ON" : "OFF"}
                  </span>
                </div>
                <div className={ok ? "text-green-700 font-semibold" : "opacity-60"}>
                  {now === undefined ? "Not evaluated" : ok ? "Match" : "Mismatch"}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 text-xs opacity-70">
        {allUsed ? "All tools placed. Wire and run." : "Place all tools to enable a valid solution."}
      </div>
    </div>
  );
}
