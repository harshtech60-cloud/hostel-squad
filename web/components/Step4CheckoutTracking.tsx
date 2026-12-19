"use client";

import { Step4LiveTracker } from "@/components/Step4LiveTracker";
import type {
  CheckPaymentStatusData,
  DuesEntry,
  GateRunnerAssignment,
  ImpactReceipt,
  MemberPreferences,
  PlaceFoodOrderData,
  TrackFoodOrderData,
} from "@/lib/swiggyMcpMock";

interface MemberShareItem {
  member: MemberPreferences;
  amount: number;
}

interface Step4CheckoutTrackingProps {
  placedOrder: PlaceFoodOrderData | null;
  squadTotalOrder: number;
  splitMode: "equal" | "itemized";
  onChangeSplitMode: (mode: "equal" | "itemized") => void;
  memberShares: MemberShareItem[];
  confirmedByHost: boolean;
  onToggleConfirmedByHost: (checked: boolean) => void;
  canPlaceOrder: boolean;
  isLoadingMcp: boolean;
  onPlaceSquadOrder: () => void;
  paymentData: CheckPaymentStatusData | null;
  onMarkMemberPaid: (memberId: string) => void;
  gateRunner: GateRunnerAssignment;
  onRotateGateRunner: () => void;
  onRefreshTracking: () => void;
  trackingData: TrackFoodOrderData | null;
  impactReceipt: ImpactReceipt;
  whatsappShareUrl: string;
  duesLedger: DuesEntry[];
  duesOpen: boolean;
  onToggleDuesOpen: () => void;
  onSimulateMissedSettle: () => void;
  onSettleDue: (dueId: string) => void;
}

export function Step4CheckoutTracking({
  placedOrder,
  squadTotalOrder,
  splitMode,
  onChangeSplitMode,
  memberShares,
  confirmedByHost,
  onToggleConfirmedByHost,
  canPlaceOrder,
  isLoadingMcp,
  onPlaceSquadOrder,
  paymentData,
  onMarkMemberPaid,
  gateRunner,
  onRotateGateRunner,
  onRefreshTracking,
  trackingData,
  impactReceipt,
  whatsappShareUrl,
  duesLedger,
  duesOpen,
  onToggleDuesOpen,
  onSimulateMissedSettle,
  onSettleDue,
}: Step4CheckoutTrackingProps) {
  return (
    <div className="flex flex-col gap-4">
      {!placedOrder ? (
        <section className="rounded-2xl border border-zinc-200 bg-white text-zinc-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-900">Auto-Split UPI Checkout</h3>
            <span className="text-xs font-extrabold text-[#9A3412]">
              Total: ₹{squadTotalOrder}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-100 p-1.5">
            <button
              type="button"
              onClick={() => onChangeSplitMode("equal")}
              className={`min-h-[44px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                splitMode === "equal" ? "bg-[#C2410C] text-white" : "text-zinc-700"
              }`}
            >
              Equal Split
            </button>
            <button
              type="button"
              onClick={() => onChangeSplitMode("itemized")}
              className={`min-h-[44px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                splitMode === "itemized" ? "bg-[#C2410C] text-white" : "text-zinc-700"
              }`}
            >
              Itemized Split
            </button>
          </div>

          <div className="space-y-2">
            {memberShares.map(({ member, amount }) => (
              <div
                key={member.id}
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-zinc-900">{member.firstName}</span>
                  <span className="text-zinc-600 ml-1.5">• {member.wing}</span>
                </div>
                <span className="font-extrabold text-zinc-900">₹{amount}</span>
              </div>
            ))}
          </div>

          {/* Host Confirmation Gate */}
          <label className="min-h-[44px] flex items-center gap-2.5 rounded-xl border border-orange-200 bg-orange-50/50 p-3 text-xs font-semibold text-zinc-800 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmedByHost}
              onChange={(e) => onToggleConfirmedByHost(e.target.checked)}
              className="accent-[#C2410C] h-5 w-5"
            />
            <span>
              Confirm consolidated squad order (<code>confirmedByHost: true</code>)
            </span>
          </label>

          {!canPlaceOrder && (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Add at least 1 dish in Step 2 before placing the squad order.
            </p>
          )}

          <button
            type="button"
            onClick={onPlaceSquadOrder}
            disabled={!confirmedByHost || !canPlaceOrder || isLoadingMcp}
            className="w-full min-h-[44px] rounded-xl bg-[#C2410C] py-3 text-sm font-bold text-white hover:bg-[#9A3412] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            Place Squad Order via Food MCP
          </button>
        </section>
      ) : (
        <Step4LiveTracker
          placedOrder={placedOrder}
          paymentData={paymentData}
          onMarkMemberPaid={onMarkMemberPaid}
          gateRunner={gateRunner}
          onRotateGateRunner={onRotateGateRunner}
          onRefreshTracking={onRefreshTracking}
          trackingData={trackingData}
          impactReceipt={impactReceipt}
          whatsappShareUrl={whatsappShareUrl}
          duesLedger={duesLedger}
          duesOpen={duesOpen}
          onToggleDuesOpen={onToggleDuesOpen}
          onSimulateMissedSettle={onSimulateMissedSettle}
          onSettleDue={onSettleDue}
        />
      )}
    </div>
  );
}
