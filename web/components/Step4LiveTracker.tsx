"use client";

import { useState } from "react";
import { ConfettiBurst } from "@/components/ConfettiBurst";
import { useCountUp } from "@/components/useCountUp";
import {
  confirmReassignmentState,
  confirmVolunteerRunner,
  createInitialGateRunnerUiState,
  getReplacementCandidates,
  markRunnerUnavailableState,
  openVolunteerSelection,
  selectReplacementCandidate,
  selectVolunteerCandidate,
  setReplacementAcceptance,
  setVolunteerAcceptance,
  switchToSelfCollect,
  toggleReassignSelection,
  type GateRunnerUiState,
} from "@/lib/gateRunnerState";
import {
  RIDER_MIN_PER_DELIVERY,
  formatPaymentStatus,
  type CheckPaymentStatusData,
  type DeliveryTrackingStage,
  type OrderPaymentStatus,
  type SquadSplitPayer,
  DuesEntry,
  GateRunnerAssignment,
  ImpactReceipt,
  PlaceFoodOrderData,
  TrackFoodOrderData,
} from "@/lib/swiggyMcpMock";

export interface LabelledMealItem {
  memberId: string;
  memberName: string;
  menu_item_id: string;
  name: string;
  quantity: number;
}

const LIVE_TRACKER_STEPS = [
  "Confirmed",
  "Preparing",
  "On the Way",
  "Arriving at Gate",
  "Ready for Pickup",
  "Collected",
] as const;

const STAGE_TO_INDEX: Record<DeliveryTrackingStage, number> = {
  CONFIRMED: 0,
  PREPARING: 1,
  ON_THE_WAY: 2,
  ARRIVING_AT_GATE: 3,
  READY_FOR_PICKUP: 4,
  COLLECTED: 5,
};

interface Step4LiveTrackerProps {
  demoMode: boolean;
  placedOrder: PlaceFoodOrderData;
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
  requestedPickupLabel: string;
  estimatedArrivalLabel: string;
  onCancelOrder: () => void;
  onStartAnotherPool: () => void;
  onOrderIndependently: () => void;
  poolLifecycleState: string;
  isPoolCancelled: boolean;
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

export function Step4LiveTracker({
  demoMode,
  placedOrder,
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
  requestedPickupLabel,
  estimatedArrivalLabel,
  onCancelOrder,
  onStartAnotherPool,
  onOrderIndependently,
  poolLifecycleState,
  isPoolCancelled,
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
}: Step4LiveTrackerProps) {
  const [replayCount, setReplayCount] = useState<number>(0);
  const [runnerUi, setRunnerUi] = useState<GateRunnerUiState>(() =>
    createInitialGateRunnerUiState(
      gateRunner.collectorId ?? "",
      availableRepresentatives,
      gateRunnerMode
    )
  );
  const [reassignedNotice, setReassignedNotice] = useState<string | null>(null);
  const [repUnavailableNotice, setRepUnavailableNotice] = useState<boolean>(false);
  const [simulatedFailedPayment, setSimulatedFailedPayment] = useState<boolean>(false);
  const animatedSaved = useCountUp(impactReceipt.rupeesSaved, 600);

  const trackerStage = trackingData ? STAGE_TO_INDEX[trackingData.stage] : 0;
  const isFinalStage = trackingData?.stage === "COLLECTED";
  const isCompletedOrCancelled = isFinalStage || isPoolCancelled;
  const isReadyOrArriving =
    !isCompletedOrCancelled &&
    (trackingData?.stage === "ARRIVING_AT_GATE" ||
      trackingData?.stage === "READY_FOR_PICKUP");
  const isCooldownActive = trackCooldownSecs > 0;
  const displayEta = (trackingData?.etaMinutes ?? 16) + gateDelayMins;
  const replacementCandidates = getReplacementCandidates(
    availableRepresentatives,
    runnerUi.unavailableRunnerId,
    gateRunner.collectorId
  );

  const handleReplayTracker = () => {
    if (isCooldownActive || isFinalStage) return;
    onReplayTracking();
    setReplayCount((c) => c + 1);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left Column: Tool-Driven Live Tracker + UPI Payment Status */}
      <div className="lg:col-span-6 space-y-4">
      <section className="relative overflow-hidden rounded-2xl border border-orange-200 bg-white text-zinc-900 p-4 space-y-3">
        {demoMode && <ConfettiBurst triggerKey={`${placedOrder.orderId}-${replayCount}`} />}

        <div className="relative z-20 flex items-center justify-between gap-2 flex-wrap">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase text-[#9A3412]">
                Order #{placedOrder.orderId}
              </span>
              <span className="rounded-full bg-orange-100 border border-orange-200 px-2 py-0.5 text-xs font-bold text-[#9A3412]">
                {poolLifecycleState}
              </span>
            </div>
            <h3 className="text-sm font-extrabold text-zinc-900">
              {isPoolCancelled
                ? "Pool Cancelled"
                : `${LIVE_TRACKER_STEPS[trackerStage]} • ${
                    isFinalStage
                      ? "Pickup Completed"
                      : trackingData?.stage === "READY_FOR_PICKUP"
                        ? "Ready at gate"
                        : `ETA ~${displayEta} mins`
                  }`}
            </h3>
          </div>
          {demoMode && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={onFastForwardTracking}
                disabled={isFinalStage}
                className="min-h-[44px] rounded-lg bg-zinc-900 px-3 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
              >
                Fast-forward demo
              </button>
              <button
                type="button"
                onClick={handleReplayTracker}
                disabled={isCooldownActive || isFinalStage}
                className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 text-xs font-bold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
              >
                {isCooldownActive ? `Replay in ${trackCooldownSecs}s` : "Replay Tracker"}
              </button>
            </div>
          )}
        </div>

        {/* 4-Step Auto-Advancing Progress */}
        <div className="relative z-20 space-y-2 pt-1">
          {LIVE_TRACKER_STEPS.map((label, idx) => {
            const isDone = idx <= trackerStage;
            const isCurrent = idx === trackerStage;
            return (
              <div key={label} className="flex items-center gap-3">
                <span
                  className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                    isDone ? "bg-[#C2410C] text-white" : "bg-zinc-200 text-zinc-600"
                  }`}
                >
                  {isDone ? "✓" : idx + 1}
                </span>
                <span
                  className={`text-xs transition-colors ${
                    isCurrent
                      ? "font-extrabold text-zinc-900"
                      : isDone
                        ? "font-semibold text-zinc-700"
                        : "text-zinc-500"
                  }`}
                >
                  {label}
                </span>
                {isCurrent && idx < LIVE_TRACKER_STEPS.length - 1 && (
                  <span className="rounded-full bg-orange-100 border border-orange-200 px-2 py-0.5 text-xs font-bold text-[#9A3412] animate-pulse">
                    Live
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {isReadyOrArriving && (
          <div
            role="status"
            className="relative z-20 rounded-xl border border-orange-300 bg-orange-50 p-3 text-xs font-bold text-[#9A3412]"
          >
            Simulated Arrival Alert:{" "}
            {trackingData?.stage === "READY_FOR_PICKUP"
              ? `Food is ready for pickup at ${trackingData.dropZoneLabel}! Share Handover PIN ${gateRunner.handoverCode}.`
              : `Rider is arriving at ${trackingData?.dropZoneLabel ?? "the approved gate"} in ~${displayEta} mins.`}
          </div>
        )}

        {gateDelayMins > 0 && !isCompletedOrCancelled && (
          <div
            role="status"
            className="relative z-20 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950"
          >
            Delay Notice: Rider delayed by ~{gateDelayMins} mins due to gate traffic. Approved
            gate drop remains active ({campusPickupHours}).
          </div>
        )}

        {trackingData && (
          <div className="relative z-20 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-950 space-y-1">
            <p>
              <span className="font-bold">Requested Pickup:</span> {requestedPickupLabel} ·{" "}
              <span className="font-bold">
                {isFinalStage ? "Status:" : "Estimated Arrival:"}
              </span>{" "}
              {isFinalStage ? "Pickup Completed" : `${estimatedArrivalLabel} (estimate)`}
            </p>
            <p>
              <span className="font-bold">Approved Gate Drop:</span> {trackingData.dropZoneLabel}{" "}
              ({campusPickupHours})
            </p>
            <p className="text-emerald-900">{gateInstructions}</p>
          </div>
        )}

        {demoMode && (
          <div className="relative z-20 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onToggleGateDelay}
              disabled={isFinalStage}
              className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 text-xs font-bold text-zinc-800 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer"
            >
              {gateDelayMins > 0 ? "Clear Gate Delay" : "Simulate Gate Delay (+10m)"}
            </button>
          </div>
        )}
      </section>

      {/* Simulated Payment Status */}
      <section className="rounded-2xl border border-orange-200 bg-white text-zinc-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <span className="text-xs font-bold uppercase text-[#9A3412]">
              Simulated UPI Split Status
            </span>
            <h3 className="text-sm font-extrabold text-zinc-900">
              {formatPaymentStatus(paymentData?.overallStatus ?? placedOrder.status)} (Simulated)
            </h3>
          </div>
          <span className="inline-flex min-h-[36px] items-center rounded-lg border border-orange-200 bg-orange-50 px-3 text-xs font-bold text-[#9A3412]">
            Simulated Payment (In-App)
          </span>
        </div>

        {paymentData && (
          <div className="space-y-2">
            {paymentData.members.some((m) => m.status !== "PAID") && (
              <p className="text-xs font-semibold text-amber-900">
                Unpaid members: {paymentData.members.filter((m) => m.status !== "PAID").length} of{" "}
                {paymentData.members.length}
              </p>
            )}
            {(simulatedFailedPayment ||
              paymentData.overallStatus === "FAILED" ||
              paymentData.overallStatus === "EXPIRED") && (
              <div
                role="status"
                className="rounded-xl border border-red-300 bg-red-50 p-3 space-y-2 text-xs text-red-900"
              >
                <p className="font-bold">
                  {paymentData.overallStatus === "EXPIRED"
                    ? "UPI payment window expired."
                    : "UPI payment failed or remains pending."}{" "}
                  Choose a recovery action:
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSimulatedFailedPayment(false);
                      const firstUnpaid = paymentData.members.find((m) => m.status !== "PAID");
                      if (firstUnpaid) onMarkMemberPaid(firstUnpaid.memberId, "PENDING_PAYMENT");
                    }}
                    className="min-h-[44px] rounded-lg bg-[#C2410C] px-3 font-bold text-white cursor-pointer"
                  >
                    Retry Simulated Payment
                  </button>
                  <button
                    type="button"
                    onClick={onCancelOrder}
                    className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 font-bold text-zinc-800 cursor-pointer"
                  >
                    Cancel Order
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
            {paymentData.members.map((pm) => (
              <div
                key={pm.memberId}
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-bold text-zinc-900">{pm.firstName}</span>
                  <span className="text-zinc-600 ml-1">• ₹{pm.amount}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      pm.status === "PAID"
                        ? "bg-emerald-100 text-emerald-900"
                        : pm.status === "FAILED" || pm.status === "EXPIRED"
                          ? "bg-red-100 text-red-900"
                          : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {formatPaymentStatus(pm.status)}
                  </span>
                  {pm.status !== "PAID" && (
                    <button
                      type="button"
                      onClick={() => onMarkMemberPaid(pm.memberId, "PAID")}
                      className="min-h-[44px] rounded-lg bg-[#C2410C] px-3 text-xs font-bold text-white hover:bg-[#9A3412] cursor-pointer"
                    >
                      Mark Paid (Simulated)
                    </button>
                  )}
                </div>
              </div>
            ))}
            {demoMode && paymentData.overallStatus !== "PAID" && (
              <div className="flex flex-wrap gap-2">
                {!simulatedFailedPayment && (
                  <button
                    type="button"
                    onClick={() => {
                      setSimulatedFailedPayment(true);
                      const target = paymentData.members.find((m) => m.status !== "PAID");
                      if (target) onMarkMemberPaid(target.memberId, "FAILED");
                    }}
                    className="min-h-[44px] rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-900 hover:bg-red-100 cursor-pointer"
                  >
                    Simulate Payment Failure
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const target = paymentData.members.find((m) => m.status !== "PAID");
                    if (target) onMarkMemberPaid(target.memberId, "EXPIRED");
                  }}
                  className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 text-xs font-bold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  Simulate Expired
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      </div>

      {/* Right Column: Gate Runner / Self-Collection + Labelled Meals + Impact + Dues */}
      <section className="lg:col-span-6 rounded-2xl border border-zinc-200 bg-white text-zinc-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold uppercase text-emerald-800">
                Campus Gate Handover
              </span>
              {demoMode && (
                <span className="rounded-full bg-zinc-100 border border-zinc-200 px-2 py-0.5 text-xs font-semibold text-zinc-600">
                  Proposed Prototype
                </span>
              )}
            </div>
            {isFinalStage ? (
              <p className="text-xs font-bold text-emerald-900 mt-0.5">
                Pickup Completed —{" "}
                {gateRunnerMode === "volunteer"
                  ? `Collected at gate by ${gateRunner.collectorFirstName} (${gateRunner.collectorWing})`
                  : "Collected via Self-Collection at gate"}
              </p>
            ) : isPoolCancelled ? (
              <p className="text-xs font-bold text-red-900 mt-0.5">
                Pool Cancelled — No gate handover required.
              </p>
            ) : gateRunnerMode === "volunteer" ? (
              <p className="text-xs font-bold text-zinc-900 mt-0.5">
                Voluntary Gate Runner: {gateRunner.collectorFirstName} ({gateRunner.collectorWing})
                · Handover PIN:{" "}
                <span className="font-mono text-[#9A3412]">{gateRunner.handoverCode}</span>
              </p>
            ) : (
              <p className="text-xs font-bold text-zinc-900 mt-0.5">
                Self-Collection at Gate — No volunteer assigned; each member collects their
                labelled packet.
              </p>
            )}
          </div>
          {!isCompletedOrCancelled && (
            <button
              type="button"
              onClick={onRefreshTracking}
              disabled={isCooldownActive}
              className="min-h-[44px] rounded-lg border border-zinc-300 px-3 text-xs font-bold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              {isCooldownActive ? `Refresh in ${trackCooldownSecs}s` : "Refresh Tracking"}
            </button>
          )}
        </div>

        {/* Active-pickup-only Gate Runner controls (never shown after Collected or Cancelled) */}
        {!isCompletedOrCancelled && (
          <>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-100 p-1">
              <button
                type="button"
                onClick={() => {
                  if (gateRunnerMode === "volunteer") return;
                  setRunnerUi((prev) =>
                    openVolunteerSelection(
                      { ...prev, mode: gateRunnerMode },
                      gateRunner.collectorId,
                      availableRepresentatives
                    )
                  );
                  setRepUnavailableNotice(false);
                }}
                className={`min-h-[44px] rounded-lg text-xs font-bold cursor-pointer ${
                  gateRunnerMode === "volunteer" ? "bg-[#C2410C] text-white" : "text-zinc-700"
                }`}
              >
                Voluntary Gate Runner
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeGateRunnerMode("self_collect");
                  setRunnerUi((prev) => switchToSelfCollect(prev));
                  setRepUnavailableNotice(false);
                }}
                className={`min-h-[44px] rounded-lg text-xs font-bold cursor-pointer ${
                  gateRunnerMode === "self_collect" ? "bg-[#C2410C] text-white" : "text-zinc-700"
                }`}
              >
                Self-Collection
              </button>
            </div>

            {runnerUi.volunteerAcceptOpen && gateRunnerMode === "self_collect" && (
              <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3 space-y-2">
                <p className="text-xs font-bold text-zinc-900">
                  Choose Gate Runner &amp; Confirm Acceptance
                </p>
                {availableRepresentatives.length > 0 && (
                  <div className="space-y-1">
                    <label
                      htmlFor="volunteer-rep-select"
                      className="block text-xs font-semibold text-zinc-800"
                    >
                      Select Volunteer Gate Runner:
                    </label>
                    <select
                      id="volunteer-rep-select"
                      value={runnerUi.pendingVolunteerId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setRunnerUi((prev) => selectVolunteerCandidate(prev, nextId));
                      }}
                      className="min-h-[44px] w-full rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-semibold text-zinc-900"
                    >
                      {availableRepresentatives.map((rep) => (
                        <option key={rep.id} value={rep.id}>
                          {rep.firstName} ({rep.wing})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <label className="flex items-start gap-2 text-xs text-zinc-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={runnerUi.volunteerAccepted}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setRunnerUi((prev) => setVolunteerAcceptance(prev, checked));
                    }}
                    className="mt-0.5 h-4 w-4 accent-[#C2410C]"
                  />
                  <span>
                    I accept the Gate Runner role for{" "}
                    <strong>
                      {(() => {
                        const chosen = availableRepresentatives.find(
                          (r) => r.id === runnerUi.pendingVolunteerId
                        );
                        return chosen
                          ? `${chosen.firstName} (${chosen.wing})`
                          : `${gateRunner.collectorFirstName} (${gateRunner.collectorWing})`;
                      })()}
                    </strong>{" "}
                    and will collect all labelled meals at the gate (simulated).
                  </span>
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!runnerUi.volunteerAccepted}
                    onClick={() => {
                      const { nextState, assignedMemberId } = confirmVolunteerRunner(runnerUi);
                      setRunnerUi(nextState);
                      if (assignedMemberId && assignedMemberId !== gateRunner.collectorId) {
                        onConfirmReassignRepresentative(assignedMemberId);
                      }
                      onChangeGateRunnerMode("volunteer");
                    }}
                    className="min-h-[44px] rounded-lg bg-[#C2410C] px-3 text-xs font-bold text-white hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Confirm Gate Runner
                  </button>
                  <button
                    type="button"
                    onClick={() => setRunnerUi((prev) => switchToSelfCollect(prev))}
                    className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 text-xs font-bold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                  >
                    Stay on Self-Collection
                  </button>
                </div>
              </div>
            )}

            {gateRunnerMode === "volunteer" && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRunnerUi((prev) => toggleReassignSelection(prev, replacementCandidates));
                  }}
                  className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 text-xs font-bold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                >
                  Reassign Representative
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunnerUi((prev) =>
                      markRunnerUnavailableState(
                        prev,
                        gateRunner.collectorId,
                        availableRepresentatives
                      )
                    );
                    setRepUnavailableNotice(true);
                    setReassignedNotice(null);
                  }}
                  className="min-h-[44px] rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-950 hover:bg-amber-100 cursor-pointer"
                >
                  Mark Runner Unavailable
                </button>
              </div>
            )}

            {reassignedNotice && (
              <p
                role="status"
                className="text-xs font-semibold text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"
              >
                {reassignedNotice}
              </p>
            )}

            {repUnavailableNotice && (
              <p
                role="status"
                className="text-xs font-semibold text-amber-950 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
              >
                {replacementCandidates.length > 0
                  ? "Current Gate Runner is unavailable. Confirm a replacement below or switch to Self-Collection."
                  : "No other volunteers remain. Switch to Self-Collection at the gate."}
              </p>
            )}

            {runnerUi.reassignOpen && (
              <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-3 space-y-2">
                {replacementCandidates.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      onChangeGateRunnerMode("self_collect");
                      setRunnerUi((prev) => switchToSelfCollect(prev));
                      setRepUnavailableNotice(false);
                    }}
                    className="min-h-[44px] rounded-lg bg-[#C2410C] px-3 text-xs font-bold text-white hover:bg-[#9A3412] cursor-pointer"
                  >
                    Switch to Self-Collection
                  </button>
                ) : (
                  <>
                    <label
                      htmlFor="reassign-rep-select"
                      className="block text-xs font-bold text-zinc-900"
                    >
                      Select replacement Gate Runner &amp; confirm acceptance:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <select
                        id="reassign-rep-select"
                        value={runnerUi.pendingRepId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setRunnerUi((prev) => selectReplacementCandidate(prev, nextId));
                        }}
                        className="min-h-[44px] flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-semibold text-zinc-900"
                      >
                        {replacementCandidates.map((rep) => (
                          <option key={rep.id} value={rep.id}>
                            {rep.firstName} ({rep.wing})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!runnerUi.reassignAccepted}
                        onClick={() => {
                          const { nextState, reassignedMemberId } =
                            confirmReassignmentState(runnerUi);
                          const chosen = replacementCandidates.find(
                            (r) => r.id === reassignedMemberId
                          );
                          if (!chosen) return;
                          setRunnerUi(nextState);
                          onConfirmReassignRepresentative(chosen.id);
                          setRepUnavailableNotice(false);
                          setReassignedNotice(
                            `Gate Runner reassigned to ${chosen.firstName} (${chosen.wing}).`
                          );
                        }}
                        className="min-h-[44px] rounded-lg bg-[#C2410C] px-3 text-xs font-bold text-white hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        Confirm Reassignment
                      </button>
                    </div>
                    <label className="flex items-start gap-2 text-xs text-zinc-800 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={runnerUi.reassignAccepted}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setRunnerUi((prev) => setReplacementAcceptance(prev, checked));
                        }}
                        className="mt-0.5 h-4 w-4 accent-[#C2410C]"
                      />
                      <span>
                        <strong>
                          {replacementCandidates.find((r) => r.id === runnerUi.pendingRepId)
                            ?.firstName ?? "Replacement volunteer"}
                        </strong>{" "}
                        accepts Gate Runner responsibility for this handover.
                      </span>
                    </label>
                  </>
                )}
              </div>
            )}
          </>
        )}

        {/* Individually Labelled Meals for Gate Handover */}
        {labelledMeals.length > 0 && (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 space-y-1.5">
            <p className="text-xs font-bold text-zinc-900">
              Individually Labelled Meals ({labelledMeals.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {labelledMeals.map((meal) => (
                <span
                  key={`${meal.menu_item_id}-${meal.memberId}`}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800"
                >
                  <strong className="font-bold">{meal.memberName}</strong>: {meal.name} ×
                  {meal.quantity}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Impact Receipt + 600ms Count-Up + Share on WhatsApp */}
        <div className="rounded-xl bg-slate-50 border border-zinc-200 p-3 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="font-bold text-zinc-900">Impact Receipt</p>
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white hover:bg-emerald-800"
            >
              Share on WhatsApp
            </a>
          </div>
          <p className="text-zinc-800 font-semibold">
            {impactReceipt.ordersBatched}{" "}
            {impactReceipt.ordersBatched === 1 ? "order" : "orders"} → 1 delivery · ₹{animatedSaved}{" "}
            saved per person · ~{impactReceipt.riderMinutesSaved} rider-mins saved (assumed{" "}
            {RIDER_MIN_PER_DELIVERY} min per delivery)
          </p>
        </div>

        {/* Collapsible Squad Dues Ledger */}
        <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-50 border-b border-zinc-200 gap-2">
            <button
              type="button"
              onClick={onToggleDuesOpen}
              className="min-h-[44px] text-xs font-bold text-zinc-900 cursor-pointer text-left"
            >
              Squad Dues Ledger ({duesLedger.filter((d) => !d.settled).length} open){" "}
              {duesOpen ? "▾" : "▸"}
            </button>
            <button
              type="button"
              onClick={onSimulateMissedSettle}
              className="min-h-[44px] text-xs font-bold text-[#9A3412] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
            >
              + Log unpaid due
            </button>
          </div>

          {duesOpen && (
            <div className="p-2.5 space-y-2">
              {duesLedger.map((due) => (
                <div
                  key={due.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-xs"
                >
                  <span>
                    {due.fromFirstName} owes {due.toFirstName} ₹{due.amount} · {due.reason}
                  </span>
                  <button
                    type="button"
                    disabled={due.settled}
                    onClick={() => onSettleDue(due.id)}
                    className="min-h-[44px] rounded-lg px-3 font-bold bg-zinc-900 text-white disabled:bg-emerald-100 disabled:text-emerald-900 cursor-pointer shrink-0"
                  >
                    {due.settled ? "Settled" : "Mark Settled"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
