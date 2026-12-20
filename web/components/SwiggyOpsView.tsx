"use client";

import { VERIFIED_GATE_ADDRESSES } from "@/lib/swiggyMcpMock";

export function SwiggyOpsView() {
  return (
    <main className="flex-1 px-5 py-5 space-y-4">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#9A3412]">
          Supply-Side Fleet Dashboard
        </span>
        <h2 className="text-lg font-bold">Batched Drops per Campus Gate</h2>
        <p className="text-xs text-zinc-600">
          Static example simulation of how Wing-Pool gate batching frees rider capacity.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-3 text-zinc-900">
          <p className="text-xs font-semibold text-zinc-600 uppercase">Batched (example)</p>
          <p className="text-lg font-extrabold text-[#9A3412]">14 Orders</p>
          <p className="text-xs text-zinc-700">→ 4 Rider Drops</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-zinc-900">
          <p className="text-xs font-semibold text-zinc-600 uppercase">Gate Wait (assumed)</p>
          <p className="text-lg font-extrabold text-emerald-800">~2 mins</p>
          <p className="text-xs text-zinc-700">Down from ~10m</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-zinc-900">
          <p className="text-xs font-semibold text-zinc-600 uppercase">Fleet Freed (example)</p>
          <p className="text-lg font-extrabold text-zinc-900">+38%</p>
          <p className="text-xs text-zinc-700">10 trips saved (assumed)</p>
        </div>
      </div>

      <div className="space-y-2.5">
        {VERIFIED_GATE_ADDRESSES.map((gate, idx) => (
          <div
            key={gate.addressId}
            className="rounded-xl border border-zinc-200 bg-white text-zinc-900 p-3 flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-bold">{gate.label}</p>
              <p className="text-xs text-zinc-600">
                {gate.wing} • {gate.gateNote}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-block rounded-full bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                {3 + (idx % 2)} orders → 1 drop
              </span>
              <p className="text-xs text-zinc-600 mt-0.5">
                Wait cut (assumed): ~10m → {Math.max(2, 10 - gate.etaSavedMins)}m
              </p>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
