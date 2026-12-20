"use client";

import { EvidenceChip } from "@/components/EvidenceChip";
import { Step4LiveTracker } from "@/components/Step4LiveTracker";
import type {
  CheckPaymentStatusData,
  DuesEntry,
  FoodCoupon,
  GateRunnerAssignment,
  ImpactReceipt,
  PlaceFoodOrderData,
  SquadSplitPayer,
  TrackFoodOrderData,
} from "@/lib/swiggyMcpMock";

interface MemberShareItem {
  member: SquadSplitPayer;
  amount: number;
}

interface Step4CheckoutTrackingProps {
  placedOrder: PlaceFoodOrderData | null;
  itemTotal: number;
  totalFees: number;
  couponDiscount: number;
  squadTotalOrder: number;
  coupons: FoodCoupon[];
  appliedCouponCode: string | null;
  onApplyCoupon: (code: string) => void;
  dropZoneLabel: string;
  splitMode: "equal" | "itemized";
  onChangeSplitMode: (mode: "equal" | "itemized") => void;
  memberShares: MemberShareItem[];
  confirmedByHost: boolean;
  onToggleConfirmedByHost: (checked: boolean) => void;
  hostUpiHandle: string;
  onChangeHostUpiHandle: (upiHandle: string) => void;
  timeoutOrderExists: boolean;
  onChangeTimeoutOrderExists: (exists: boolean) => void;
  orderNotice: string | null;
  canPlaceOrder: boolean;
  isLoadingMcp: boolean;
  onPlaceSquadOrder: () => void;
  onSimulateTimeoutOrder: () => void;
  paymentData: CheckPaymentStatusData | null;
  onMarkMemberPaid: (memberId: string) => void;
  gateRunner: GateRunnerAssignment;
  onRotateGateRunner: () => void;
  onRefreshTracking: () => void;
  onFastForwardTracking: () => void;
  onReplayTracking: () => void;
  trackCooldownSecs: number;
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
  itemTotal,
  totalFees,
  couponDiscount,
  squadTotalOrder,
  coupons,
  appliedCouponCode,
  onApplyCoupon,
  dropZoneLabel,
  splitMode,
  onChangeSplitMode,
  memberShares,
  confirmedByHost,
  onToggleConfirmedByHost,
  hostUpiHandle,
  onChangeHostUpiHandle,
  timeoutOrderExists,
  onChangeTimeoutOrderExists,
  orderNotice,
  canPlaceOrder,
  isLoadingMcp,
  onPlaceSquadOrder,
  onSimulateTimeoutOrder,
  paymentData,
  onMarkMemberPaid,
  gateRunner,
  onRotateGateRunner,
  onRefreshTracking,
  onFastForwardTracking,
  onReplayTracking,
  trackCooldownSecs,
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
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-zinc-900">Auto-Split UPI Checkout</h3>
            <span className="text-xs font-extrabold text-[#9A3412]">
              Total: ₹{squadTotalOrder}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <EvidenceChip id="paymentFriction" />
            <EvidenceChip id="hostChases" />
            <EvidenceChip id="waitFirst" />
            <EvidenceChip id="wantAutoSplit" />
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

          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 space-y-1 text-xs">
            <div className="flex items-center justify-between text-zinc-700">
              <span>Items</span>
              <span>₹{itemTotal}</span>
            </div>
            <div className="flex items-center justify-between text-zinc-700">
              <span>Delivery + Platform</span>
              <span>₹{totalFees}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex items-center justify-between font-bold text-emerald-700">
                <span>Coupon</span>
                <span>-₹{couponDiscount}</span>
              </div>
            )}
            <div className="flex items-center justify-between font-extrabold text-zinc-900 border-t border-zinc-200 pt-1">
              <span>Order Total</span>
              <span>₹{squadTotalOrder}</span>
            </div>
          </div>

          {coupons.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {coupons.map((coupon) => {
                const isApplied = appliedCouponCode === coupon.code;
                return (
                  <button
                    key={coupon.code}
                    type="button"
                    disabled={!coupon.eligible || isApplied || isLoadingMcp}
                    onClick={() => onApplyCoupon(coupon.code)}
                    className={`min-h-[44px] rounded-lg border px-3 py-1 text-xs font-bold transition-colors ${
                      isApplied
                        ? "bg-emerald-700 border-emerald-700 text-white"
                        : coupon.eligible
                          ? "bg-emerald-100 border-emerald-300 text-emerald-900 hover:bg-emerald-200 cursor-pointer"
                          : "bg-zinc-100 border-zinc-200 text-zinc-600 opacity-75 cursor-not-allowed"
                    }`}
                  >
                    {coupon.code}:{" "}
                    {isApplied
                      ? `Applied (-₹${coupon.discountAmount})`
                      : coupon.eligible
                        ? `Apply (-₹${coupon.discountAmount})`
                        : `Min ₹${coupon.minOrderValue}`}
                  </button>
                );
              })}
            </div>
          )}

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

          {/* Host UPI Handle */}
          <div>
            <label htmlFor="host-upi-handle" className="block text-xs font-semibold text-zinc-700 mb-1">
              Host UPI Handle
            </label>
            <input
              id="host-upi-handle"
              type="text"
              value={hostUpiHandle}
              onChange={(e) => onChangeHostUpiHandle(e.target.value)}
              placeholder="e.g. aarav.h4@okicici"
              className="w-full min-h-[44px] rounded-xl border border-zinc-200 px-3 text-xs font-mono text-zinc-900 focus:border-[#FC8019] focus:outline-none"
            />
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
              I confirm this order of ₹{squadTotalOrder} to {dropZoneLabel}
            </span>
          </label>

          {!canPlaceOrder && (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Add at least 1 dish in Step 2 before placing the squad order.
            </p>
          )}

          {orderNotice && (
            <p className="text-xs font-semibold text-amber-950 bg-amber-50 border border-amber-300 rounded-lg px-3 py-2">
              {orderNotice}
            </p>
          )}

          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 space-y-2">
            <span className="block text-xs font-semibold text-zinc-700">
              Timeout Demo Mode
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onChangeTimeoutOrderExists(true)}
                className={`min-h-[44px] rounded-lg px-2 text-xs font-bold border cursor-pointer transition-colors ${
                  timeoutOrderExists
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-zinc-700 border-zinc-200"
                }`}
              >
                timeout, order exists
              </button>
              <button
                type="button"
                onClick={() => onChangeTimeoutOrderExists(false)}
                className={`min-h-[44px] rounded-lg px-2 text-xs font-bold border cursor-pointer transition-colors ${
                  !timeoutOrderExists
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-zinc-700 border-zinc-200"
                }`}
              >
                timeout, order missing
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={onPlaceSquadOrder}
              disabled={!confirmedByHost || !canPlaceOrder || isLoadingMcp}
              className="flex-1 min-h-[44px] rounded-xl bg-[#C2410C] py-3 px-4 text-sm font-bold text-white hover:bg-[#9A3412] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              {isLoadingMcp ? "Placing Order..." : "Place Squad Order via Food MCP"}
            </button>
            <button
              type="button"
              onClick={onSimulateTimeoutOrder}
              disabled={!confirmedByHost || !canPlaceOrder || isLoadingMcp}
              className="min-h-[44px] rounded-xl border border-zinc-300 bg-white px-3 text-xs font-bold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              Simulate Timeout
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-3">
          {orderNotice && (
            <p
              role="status"
              className="text-xs font-semibold text-amber-950 bg-amber-50 border border-amber-300 rounded-xl px-3.5 py-2.5"
            >
              {orderNotice}
            </p>
          )}
          <Step4LiveTracker
          placedOrder={placedOrder}
          paymentData={paymentData}
          onMarkMemberPaid={onMarkMemberPaid}
          gateRunner={gateRunner}
          onRotateGateRunner={onRotateGateRunner}
          onRefreshTracking={onRefreshTracking}
          onFastForwardTracking={onFastForwardTracking}
          onReplayTracking={onReplayTracking}
          trackCooldownSecs={trackCooldownSecs}
          trackingData={trackingData}
          impactReceipt={impactReceipt}
          whatsappShareUrl={whatsappShareUrl}
          duesLedger={duesLedger}
          duesOpen={duesOpen}
          onToggleDuesOpen={onToggleDuesOpen}
          onSimulateMissedSettle={onSimulateMissedSettle}
          onSettleDue={onSettleDue}
        />
        </div>
      )}
    </div>
  );
}
