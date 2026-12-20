"use client";

import { EvidenceChip } from "@/components/EvidenceChip";
import { useCountUp } from "@/components/useCountUp";
import {
  OPEN_WING_POOLS,
  findCompatiblePools,
  type PickupWindow,
  type SoloVsSquadResult,
  type WeeklyBudgetStatus,
} from "@/lib/swiggyMcpMock";

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface Step3WingPoolProps {
  demoMode: boolean;
  selectedRestaurantId: string;
  selectedRestaurantName: string;
  currentWing: string;
  addressId: string;
  pickupWindow: PickupWindow;
  selectedPoolId: string;
  secondsLeft: number;
  isPoolClosed: boolean;
  joinedPoolIds: Record<string, boolean>;
  onTogglePool: (poolId: string) => void;
  onRestartPool: (poolId: string) => void;
  customPoolStarted: boolean;
  onStartCustomPool: () => void;
  poolMemberCount: number;
  soloVsSquad: SoloVsSquadResult;
  weeklyBudget: WeeklyBudgetStatus;
}

export function Step3WingPool({
  demoMode,
  selectedRestaurantId,
  selectedRestaurantName,
  currentWing,
  addressId,
  pickupWindow,
  selectedPoolId,
  secondsLeft,
  isPoolClosed,
  joinedPoolIds,
  onTogglePool,
  onRestartPool,
  customPoolStarted,
  onStartCustomPool,
  poolMemberCount,
  soloVsSquad,
  weeklyBudget,
}: Step3WingPoolProps) {
  const animatedSaved = useCountUp(soloVsSquad.totalSaved, 600);
  const matchingPools = findCompatiblePools(OPEN_WING_POOLS, {
    wing: currentWing,
    addressId,
    pickupWindow,
    restaurantId: selectedRestaurantId,
  });
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
      <section className="rounded-2xl border border-orange-200 bg-orange-50/50 p-4 space-y-3 text-zinc-900 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-bold uppercase text-[#9A3412]">
            Open Wing-Pool • {selectedRestaurantName} ({currentWing})
          </span>
          <span className="text-xs font-semibold text-zinc-700">
            Delivery ₹40 + Platform ₹18
          </span>
        </div>
        {demoMode && (
          <div className="flex flex-wrap gap-1.5">
            <EvidenceChip id="cancelledSmallOrders" />
            <EvidenceChip id="wantPooledFees" />
          </div>
        )}

        <div className="space-y-2.5">
          {matchingPools.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-3.5 space-y-2.5">
              {!customPoolStarted ? (
                <>
                  <p className="text-xs font-semibold text-zinc-800">
                    No open pool for your wing at this restaurant. Start one
                  </p>
                  <button
                    type="button"
                    onClick={onStartCustomPool}
                    className="min-h-[44px] rounded-lg bg-[#C2410C] px-3.5 text-xs font-bold text-white hover:bg-[#9A3412] cursor-pointer transition-colors"
                  >
                    Start Squad Pool
                  </button>
                </>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-zinc-900">{selectedRestaurantName}</h4>
                    <span className="rounded-full bg-emerald-100 border border-emerald-300 px-2 py-0.5 text-xs font-bold text-emerald-900">
                      Squad Pool Active ✓
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600">
                    {currentWing} • Owned by your current squad
                  </p>
                </div>
              )}
            </div>
          ) : (
            matchingPools.map((pool) => {
            const isSelected = selectedPoolId === pool.poolId;
            const isJoined = Boolean(joinedPoolIds[pool.poolId]);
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
                    <p className="text-xs text-zinc-600 mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span>{pool.wing} •</span>
                      {isPoolClosed ? (
                        <span className="rounded-full bg-red-100 border border-red-300 px-2 py-0.5 text-xs font-bold text-red-900">
                          Pool closed
                        </span>
                      ) : (
                        <>
                          <span>Closes in</span>
                          <span className="font-mono font-bold text-[#9A3412]">
                            {formatTimer(secondsLeft)}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isPoolClosed}
                    onClick={() => onTogglePool(pool.poolId)}
                    className={`min-h-[44px] rounded-lg px-3 text-xs font-bold shrink-0 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      isJoined
                        ? "bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
                        : "bg-[#C2410C] text-white hover:bg-[#9A3412] cursor-pointer"
                    }`}
                  >
                    {isJoined ? "Joined Pool ✓" : "Join Pool"}
                  </button>
                </div>

                {isPoolClosed && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 space-y-2">
                    <p className="text-xs font-semibold text-amber-950">
                      Pool closed. Order with your current squad, or start a new pool.
                    </p>
                    <button
                      type="button"
                      onClick={() => onRestartPool(pool.poolId)}
                      className="min-h-[44px] rounded-lg bg-[#C2410C] px-3 text-xs font-bold text-white hover:bg-[#9A3412] cursor-pointer transition-colors"
                    >
                      Start new pool (15 min)
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {pool.joinedMembers.map((jm) => {
                    const itemSummary = jm.items
                      .map((it) => `${it.name} (₹${it.price})`)
                      .join(", ");
                    return (
                      <span
                        key={jm.id}
                        className="rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-xs font-medium text-zinc-800"
                      >
                        {jm.firstName} • {jm.wing} — {itemSummary}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
            })
          )}
        </div>
      </section>

      {/* Solo vs Squad Real Fee Split + Weekly Budget Guardrail */}
      <div className="flex flex-col justify-between gap-4">
      <section className="rounded-2xl bg-emerald-950 text-white p-4 space-y-2 flex-1 flex flex-col justify-center">
        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
          Solo vs Squad Fee-Split ({poolMemberCount} {poolMemberCount === 1 ? "payer" : "payers"})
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
          <span className="text-xs font-bold">Real Fee Savings (per person)</span>
          <span className="text-base font-extrabold text-emerald-300">
            ₹{animatedSaved} saved per person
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
        <div className="flex items-center justify-between font-bold gap-2">
          <span className="flex items-center gap-1.5">
            <span>Weekly Student Guardrail (₹3,500/mo example allowance)</span>
            <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs font-semibold">
              Beyond MCP
            </span>
          </span>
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
