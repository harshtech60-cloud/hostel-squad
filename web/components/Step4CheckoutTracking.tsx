"use client";

import { EvidenceChip } from "@/components/EvidenceChip";
import { Step4LiveTracker, type LabelledMealItem } from "@/components/Step4LiveTracker";
import type {
  CheckPaymentStatusData,
  DuesEntry,
  FoodCoupon,
  GateRunnerAssignment,
  ImpactReceipt,
  OrderPaymentStatus,
  PlaceFoodOrderData,
  SquadSplitPayer,
  TrackFoodOrderData,
} from "@/lib/swiggyMcpMock";

interface MemberShareItem {
  member: SquadSplitPayer;
  itemsTotal: number;
  deliveryFeeShare: number;
  platformFeeShare: number;
  discountShare: number;
  amount: number;
}

interface Step4CheckoutTrackingProps {
  demoMode: boolean;
  placedOrder: PlaceFoodOrderData | null;
  itemTotal: number;
  totalFees: number;
  couponDiscount: number;
  squadTotalOrder: number;
  coupons: FoodCoupon[];
  appliedCouponCode: string | null;
  onApplyCoupon: (code: string) => void;
  dropZoneLabel: string;
  requestedPickupLabel: string;
  estimatedArrivalLabel: string;
  hostMemberId: string;
  onRemovePayer: (memberId: string) => void;
  totalsChangedNeedsReview: boolean;
  frozenReviewTotal: number | null;
  restaurantUnavailable: boolean;
  onToggleRestaurantUnavailable: () => void;
  onChooseAnotherRestaurant: () => void;
  onCancelOrder: () => void;
  onStartAnotherPool: () => void;
  onOrderIndependently: () => void;
  poolLifecycleState: string;
  isPoolCancelled: boolean;
  onCancelPool: () => void;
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
  isSelectedSlotAvailable: boolean;
  nextAvailableSlotLabel: string | null;
  onSwitchToNextAvailableSlot: () => void;
  isLoadingMcp: boolean;
  onPlaceSquadOrder: () => void;
  onSimulateTimeoutOrder: () => void;
  paymentData: CheckPaymentStatusData | null;
  onMarkMemberPaid: (memberId: string, nextStatus?: OrderPaymentStatus) => void;
  gateRunner: GateRunnerAssignment;
  gateRunnerMode: "volunteer" | "self_collect";
  onChangeGateRunnerMode: (mode: "volunteer" | "self_collect") => void;
  availableRepresentatives: SquadSplitPayer[];
  onConfirmReassignRepresentative: (memberId: string) => void;
  gateInstructions: string;
  campusPickupHours: string;
  gateDelayMins: number;
  onToggleGateDelay: () => void;
  labelledMeals: LabelledMealItem[];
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
  demoMode,
  placedOrder,
  itemTotal,
  totalFees,
  couponDiscount,
  squadTotalOrder,
  coupons,
  appliedCouponCode,
  onApplyCoupon,
  dropZoneLabel,
  requestedPickupLabel,
  estimatedArrivalLabel,
  hostMemberId,
  onRemovePayer,
  totalsChangedNeedsReview,
  frozenReviewTotal,
  restaurantUnavailable,
  onToggleRestaurantUnavailable,
  onChooseAnotherRestaurant,
  onCancelOrder,
  onStartAnotherPool,
  onOrderIndependently,
  poolLifecycleState,
  isPoolCancelled,
  onCancelPool,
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
  isSelectedSlotAvailable,
  nextAvailableSlotLabel,
  onSwitchToNextAvailableSlot,
  isLoadingMcp,
  onPlaceSquadOrder,
  onSimulateTimeoutOrder,
  paymentData,
  onMarkMemberPaid,
  gateRunner,
  gateRunnerMode,
  onChangeGateRunnerMode,
  availableRepresentatives,
  onConfirmReassignRepresentative,
  gateInstructions,
  campusPickupHours,
  gateDelayMins,
  onToggleGateDelay,
  labelledMeals,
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="lg:col-span-7 rounded-2xl border border-zinc-200 bg-white text-zinc-900 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-zinc-900">Review &amp; Auto-Split</h3>
              <span className="rounded-full bg-orange-100 border border-orange-200 px-2 py-0.5 text-xs font-bold text-[#9A3412]">
                {poolLifecycleState}
              </span>
            </div>
            <span className="rounded-full bg-[#C2410C] px-3 py-1 text-sm font-extrabold text-white">
              Final Total: ₹{squadTotalOrder}
            </span>
          </div>
          <p className="text-xs text-zinc-600">
            Shared delivery &amp; platform fees and coupons are split evenly across active payers;
            Itemized Split adds each student&apos;s own dishes.
          </p>
          {demoMode && (
            <div className="flex flex-wrap gap-1.5">
              <EvidenceChip id="paymentFriction" />
              <EvidenceChip id="hostChases" />
              <EvidenceChip id="waitFirst" />
              <EvidenceChip id="wantAutoSplit" />
            </div>
          )}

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
              <span>Requested Pickup</span>
              <span className="font-semibold text-zinc-900">{requestedPickupLabel}</span>
            </div>
            <div className="flex items-center justify-between text-zinc-700">
              <span>Estimated Arrival</span>
              <span className="font-semibold text-zinc-900">{estimatedArrivalLabel}</span>
            </div>
            <div className="flex items-center justify-between text-zinc-700 border-t border-zinc-200 pt-1">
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
            {memberShares.map((share) => (
              <div
                key={share.member.id}
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div>
                    <span className="font-bold text-zinc-900">{share.member.firstName}</span>
                    <span className="text-zinc-600 ml-1.5">• {share.member.wing}</span>
                  </div>
                  <p className="text-xs text-zinc-600">
                    Items ₹{share.itemsTotal} · Delivery ₹{share.deliveryFeeShare} · Platform ₹
                    {share.platformFeeShare}
                    {share.discountShare > 0 ? ` · Discount -₹${share.discountShare}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-extrabold text-zinc-900">₹{share.amount}</span>
                  {share.member.id !== hostMemberId && (
                    <button
                      type="button"
                      onClick={() => onRemovePayer(share.member.id)}
                      className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                    >
                      Leave
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {frozenReviewTotal !== null && !totalsChangedNeedsReview && (
            <div
              role="status"
              className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-950"
            >
              Reviewed &amp; Frozen Total: ₹{frozenReviewTotal} — Ready for simulated UPI order.
            </div>
          )}

          {totalsChangedNeedsReview && (
            <div
              role="status"
              className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950"
            >
              Totals updated (coupon or membership changed) — please review the recalculated
              shares and re-confirm below.
            </div>
          )}

          {restaurantUnavailable && (
            <div
              role="status"
              className="rounded-xl border border-red-300 bg-red-50 p-3 space-y-2 text-xs text-red-900"
            >
              <p className="font-bold">
                Restaurant became unavailable. Choose a recovery action:
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onChooseAnotherRestaurant}
                  className="min-h-[44px] rounded-lg bg-[#C2410C] px-3 font-bold text-white cursor-pointer"
                >
                  Choose Another Restaurant
                </button>
                <button
                  type="button"
                  onClick={onStartAnotherPool}
                  className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 font-bold text-zinc-800 cursor-pointer"
                >
                  Start Another Pool
                </button>
                <button
                  type="button"
                  onClick={onOrderIndependently}
                  className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 font-bold text-zinc-800 cursor-pointer"
                >
                  Order Independently
                </button>
              </div>
            </div>
          )}

          {isPoolCancelled && (
            <div
              role="status"
              className="rounded-xl border border-red-300 bg-red-50 p-3 space-y-2 text-xs text-red-900"
            >
              <p className="font-bold">This pool has been cancelled.</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onStartAnotherPool}
                  className="min-h-[44px] rounded-lg bg-[#C2410C] px-3 font-bold text-white cursor-pointer"
                >
                  Start Another Pool
                </button>
                <button
                  type="button"
                  onClick={onOrderIndependently}
                  className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 font-bold text-zinc-800 cursor-pointer"
                >
                  Order Independently
                </button>
              </div>
            </div>
          )}

        </section>

        <section className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-white text-zinc-900 p-4 space-y-3">
          <h3 className="text-sm font-bold text-zinc-900">Confirm &amp; Pay (Simulated)</h3>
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

          {!isSelectedSlotAvailable && (
            <div
              role="status"
              className="text-xs font-semibold text-amber-950 bg-amber-50 border border-amber-300 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2"
            >
              <span>
                {nextAvailableSlotLabel
                  ? `Selected pickup slot is outside campus hours (${campusPickupHours}).`
                  : `Campus gate is closed for all pickup slots (${campusPickupHours}).`}
              </span>
              {nextAvailableSlotLabel && (
                <button
                  type="button"
                  onClick={onSwitchToNextAvailableSlot}
                  className="min-h-[36px] rounded-lg bg-[#C2410C] px-3 font-bold text-white hover:bg-[#9A3412] cursor-pointer"
                >
                  Switch to {nextAvailableSlotLabel}
                </button>
              )}
            </div>
          )}

          {!canPlaceOrder && isSelectedSlotAvailable && (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Add at least 1 dish in Step 2 before placing the squad order.
            </p>
          )}

          {orderNotice && (
            <p className="text-xs font-semibold text-amber-950 bg-amber-50 border border-amber-300 rounded-lg px-3 py-2">
              {orderNotice}
            </p>
          )}

          {demoMode && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={onToggleRestaurantUnavailable}
                className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                {restaurantUnavailable
                  ? "Restore Restaurant Availability"
                  : "Simulate Restaurant Unavailable"}
              </button>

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
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={onPlaceSquadOrder}
              disabled={
                !confirmedByHost ||
                !canPlaceOrder ||
                !isSelectedSlotAvailable ||
                isPoolCancelled ||
                isLoadingMcp
              }
              className="flex-1 min-h-[44px] rounded-xl bg-[#C2410C] py-3 px-4 text-sm font-bold text-white hover:bg-[#9A3412] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              {isLoadingMcp ? "Placing Order..." : "Place Squad Order (Simulated)"}
            </button>
            {!isPoolCancelled && (
              <button
                type="button"
                onClick={onCancelPool}
                className="min-h-[44px] rounded-xl border border-zinc-300 bg-white px-3 text-xs font-bold text-zinc-700 hover:bg-zinc-50 cursor-pointer transition-colors"
              >
                Cancel Pool
              </button>
            )}
            {demoMode && (
              <button
                type="button"
                onClick={onSimulateTimeoutOrder}
                disabled={
                  !confirmedByHost ||
                  !canPlaceOrder ||
                  !isSelectedSlotAvailable ||
                  isPoolCancelled ||
                  isLoadingMcp
                }
                className="min-h-[44px] rounded-xl border border-zinc-300 bg-white px-3 text-xs font-bold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Simulate Timeout
              </button>
            )}
          </div>
          <p className="text-xs text-zinc-500">
            Simulated UPI checkout — no real money is charged.
          </p>
        </section>
        </div>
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
          demoMode={demoMode}
          placedOrder={placedOrder}
          paymentData={paymentData}
          onMarkMemberPaid={onMarkMemberPaid}
          gateRunner={gateRunner}
          gateRunnerMode={gateRunnerMode}
          onChangeGateRunnerMode={onChangeGateRunnerMode}
          availableRepresentatives={availableRepresentatives}
          onConfirmReassignRepresentative={onConfirmReassignRepresentative}
          gateInstructions={gateInstructions}
          campusPickupHours={campusPickupHours}
          gateDelayMins={gateDelayMins}
          onToggleGateDelay={onToggleGateDelay}
          labelledMeals={labelledMeals}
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
          requestedPickupLabel={requestedPickupLabel}
          estimatedArrivalLabel={estimatedArrivalLabel}
          onCancelOrder={onCancelOrder}
          onStartAnotherPool={onStartAnotherPool}
          onOrderIndependently={onOrderIndependently}
          poolLifecycleState={poolLifecycleState}
          isPoolCancelled={isPoolCancelled}
          onSettleDue={onSettleDue}
        />
        </div>
      )}
    </div>
  );
}
