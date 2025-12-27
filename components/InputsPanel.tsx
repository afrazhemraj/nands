import type { Signal } from "@/game/types";

export default function InputsPanel({
  inputs,
}: {
  inputs: { id: string; label: string; value: Signal }[];
}) {
  return (
    <div className="rounded-xl border p-3">
      <div className="mb-2 font-medium">Inputs (Fixed)</div>
      <div className="space-y-2">
        {inputs.map(i => (
          <div key={i.id} className="flex items-center justify-between rounded-lg border px-3 py-2">
            <div className="text-sm">{i.label}</div>
            <div className={`text-xs font-semibold ${i.value ? "text-green-700" : "text-red-700"}`}>
              {i.value ? "ON" : "OFF"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
