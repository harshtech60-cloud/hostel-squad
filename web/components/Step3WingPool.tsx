"use client";

import { useCountUp } from "@/components/useCountUp";
import {
  OPEN_WING_POOLS,
  type SoloVsSquadResult,
  type WeeklyBudgetStatus,
} from "@/lib/swiggyMcpMock";

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface Step3WingPoolProps {
  selectedPoolId: string;
  poolCountdowns: Record<string, number>;
  joinedPoolIds: Record<string, boolean>;
  onTogglePool: (poolId: string) => void;
  poolMemberCount: number;
  soloVsSquad: SoloVsSquadResult;
  weeklyBudget: WeeklyBudgetStatus;
}

export function Step3WingPool({
  selectedPoolId,
  poolCountdowns,
  joinedPoolIds,
  onTogglePool,
  poolMemberCount,
  soloVsSquad,
  weeklyBudget,
}: Step3WingPoolProps) {
  const animatedSaved = useCountUp(soloVsSquad.totalSaved, 600);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
      <section className="rounded-2xl border border-orange-200 bg-orange-50/50 p-4 space-y-3 text-zinc-900 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-bold uppercase text-[#9A3412]">
            Open Wing-Pools (Single Restaurant Each)
          </span>
          <span className="text-xs font-semibold text-zinc-700">
            Delivery ₹40 + Platform ₹18
          </span>
        </div>

        <div className="space-y-2.5">
          {OPEN_WING_POOLS.map((pool) => {
            const isSelected = selectedPoolId === pool.poolId;
            const isJoined = Boolean(joinedPoolIds[pool.poolId]);
            const secs = poolCountdowns[pool.poolId] ?? pool.closesAtSeconds;
            return (
              <div
                key={pool.poolId}
                className={`rounded-xl border p-3 bg-white space-y-2.5 ${
                  isSelected ? "border-[#FC8019] ring-2 ring-orange-200" : "border-zinc-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-zinc-900">{pool.restaurantName}</h4>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      {pool.wing} • Closes in{" "}
                      <span className="font-mono font-bold text-[#9A3412]">
                        {formatTimer(secs)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTogglePool(pool.poolId)}
                    className={`min-h-[44px] rounded-lg px-3 text-xs font-bold cursor-pointer shrink-0 transition-colors ${
                      isJoined
                        ? "bg-emerald-700 text-white hover:bg-emerald-800"
                        : "bg-[#C2410C] text-white hover:bg-[#9A3412]"
                    }`}
                  >
                    {isJoined ? "Joined Pool ✓" : "Join Pool"}
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {pool.joinedMembers.map((jm) => (
                    <span
                      key={jm.id}
                      className="rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-xs font-medium text-zinc-800"
                    >
                      {jm.firstName} • {jm.wing}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Solo vs Squad Real Fee Split + Weekly Budget Guardrail */}
      <div className="flex flex-col justify-between gap-4">
      <section className="rounded-2xl bg-emerald-950 text-white p-4 space-y-2 flex-1 flex flex-col justify-center">
        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
          Solo vs Squad Fee-Split ({poolMemberCount} pooled members)
        </h4>
        <div className="flex items-center justify-between text-xs">
          <span className="text-emerald-200">Solo Order (Items + ₹58 fees)</span>
          <span className="font-bold">₹{soloVsSquad.soloTotal}</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-emerald-200">Squad Fee Share (₹58 ÷ {poolMemberCount})</span>
          <span className="font-bold text-emerald-300">₹{soloVsSquad.squadShareOfFees}</span>
        </div>
        <div className="border-t border-emerald-800 pt-2 flex items-center justify-between">
          <span className="text-xs font-bold">Real Fee Savings</span>
          <span className="text-base font-extrabold text-emerald-300">
            ₹{animatedSaved} saved
          </span>
        </div>
      </section>

      {/* Weekly Budget Guardrail */}
      <section
        className={`rounded-xl border p-3 text-xs ${
          weeklyBudget.warningLevel === "exceeded"
            ? "bg-red-50 border-red-200 text-red-900"
            : weeklyBudget.warningLevel === "warning"
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
        }`}
      >
        <div className="flex items-center justify-between font-bold">
          <span>Weekly Student Guardrail (₹3,500/mo)</span>
          <span>
            ₹{weeklyBudget.projectedTotal} / ₹{weeklyBudget.weeklyLimit}
          </span>
        </div>
        <p className="mt-1 text-xs">{weeklyBudget.message}</p>
      </section>
      </div>
    </div>
  );
}
