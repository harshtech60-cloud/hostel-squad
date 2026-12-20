"use client";

import { useState } from "react";
import { ConfettiBurst } from "@/components/ConfettiBurst";
import { useCountUp } from "@/components/useCountUp";
import {
  RIDER_MIN_PER_DELIVERY,
  formatPaymentStatus,
  type CheckPaymentStatusData,
  type DeliveryTrackingStage,
  DuesEntry,
  GateRunnerAssignment,
  ImpactReceipt,
  PlaceFoodOrderData,
  TrackFoodOrderData,
} from "@/lib/swiggyMcpMock";

const LIVE_TRACKER_STEPS = [
  "Confirmed",
  "Kitchen Preparing",
  "Out to Gate Drop Zone",
  "Handed to Gate Runner",
] as const;

const STAGE_TO_INDEX: Record<DeliveryTrackingStage, number> = {
  CONFIRMED: 0,
  PREPARING_AT_RESTAURANT: 1,
  OUT_FOR_DELIVERY: 2,
  DELIVERED_TO_GATE: 3,
};

interface Step4LiveTrackerProps {
  placedOrder: PlaceFoodOrderData;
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

export function Step4LiveTracker({
  placedOrder,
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
}: Step4LiveTrackerProps) {
  const [replayCount, setReplayCount] = useState<number>(0);
  const animatedSaved = useCountUp(impactReceipt.rupeesSaved, 600);

  const trackerStage = trackingData ? STAGE_TO_INDEX[trackingData.stage] : 0;
  const isDeliveredToGate = trackingData?.stage === "DELIVERED_TO_GATE";
  const isCooldownActive = trackCooldownSecs > 0;

  const handleReplayTracker = () => {
    if (isCooldownActive) return;
    onReplayTracking();
    setReplayCount((c) => c + 1);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left Column: Tool-Driven Live Tracker + UPI Payment Status */}
      <div className="lg:col-span-6 space-y-4">
      <section className="relative overflow-hidden rounded-2xl border border-orange-200 bg-white text-zinc-900 p-4 space-y-3">
        <ConfettiBurst triggerKey={`${placedOrder.orderId}-${replayCount}`} />

        <div className="relative z-20 flex items-center justify-between gap-2 flex-wrap">
          <div>
            <span className="text-xs font-bold uppercase text-[#9A3412]">
              Order #{placedOrder.orderId}
            </span>
            <h3 className="text-sm font-extrabold text-zinc-900">
              {LIVE_TRACKER_STEPS[trackerStage]} •{" "}
              {isDeliveredToGate
                ? "Delivered to gate"
                : trackingData
                  ? `ETA ${trackingData.etaMinutes} mins`
                  : placedOrder.estimatedDelivery}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={onFastForwardTracking}
              disabled={isDeliveredToGate}
              className="min-h-[44px] rounded-lg bg-zinc-900 px-3 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              Fast-forward demo
            </button>
            <button
              type="button"
              onClick={handleReplayTracker}
              disabled={isCooldownActive}
              className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 text-xs font-bold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              {isCooldownActive ? `Replay in ${trackCooldownSecs}s` : "Replay Tracker"}
            </button>
          </div>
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

        {trackingData && (
          <div className="relative z-20 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-950">
            <span className="font-bold">Drop Zone:</span> {trackingData.dropZoneLabel}
          </div>
        )}
      </section>

      {/* UPI Payment Status */}
      <section className="rounded-2xl border border-orange-200 bg-white text-zinc-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <span className="text-xs font-bold uppercase text-[#9A3412]">UPI Split Status</span>
            <h3 className="text-sm font-extrabold text-zinc-900">
              {formatPaymentStatus(paymentData?.overallStatus ?? placedOrder.status)}
            </h3>
          </div>
          {placedOrder.upiIntentUrl && (
            <a
              href={placedOrder.upiIntentUrl}
              className="inline-flex min-h-[44px] items-center rounded-lg bg-zinc-900 px-3.5 text-xs font-bold text-white hover:bg-zinc-800"
            >
              Open UPI Intent
            </a>
          )}
        </div>

        {paymentData && (
          <div className="space-y-2">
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
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {formatPaymentStatus(pm.status)}
                  </span>
                  {pm.status !== "PAID" && (
                    <button
                      type="button"
                      onClick={() => onMarkMemberPaid(pm.memberId)}
                      className="min-h-[44px] rounded-lg bg-[#C2410C] px-3 text-xs font-bold text-white hover:bg-[#9A3412] cursor-pointer"
                    >
                      Mark paid (host)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      </div>

      {/* Right Column: Gate Runner + Impact Receipt + Dues Ledger */}
      <section className="lg:col-span-6 rounded-2xl border border-zinc-200 bg-white text-zinc-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold uppercase text-emerald-800">
                Gate Runner Assigned
              </span>
              <span className="rounded-full bg-zinc-100 border border-zinc-200 px-2 py-0.5 text-xs font-semibold text-zinc-600">
                Beyond MCP
              </span>
            </div>
            <p className="text-xs font-bold text-zinc-900 mt-0.5">
              Gate Runner: {gateRunner.collectorFirstName} ({gateRunner.collectorWing}) · Handover
              PIN: <span className="font-mono text-[#9A3412]">{gateRunner.handoverCode}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshTracking}
            disabled={isCooldownActive}
            className="min-h-[44px] rounded-lg border border-zinc-300 px-3 text-xs font-bold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            {isCooldownActive ? `Refresh in ${trackCooldownSecs}s` : "Refresh Tracking"}
          </button>
        </div>

        <button
          type="button"
          onClick={onRotateGateRunner}
          className="min-h-[44px] inline-flex items-center text-xs font-bold text-[#9A3412] hover:underline cursor-pointer"
        >
          Rotate Gate Runner →
        </button>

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
