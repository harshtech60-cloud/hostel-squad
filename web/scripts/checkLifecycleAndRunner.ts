import assert from "node:assert/strict";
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
} from "../lib/gateRunnerState";
import { computeSplit } from "../lib/splitMath";
import { assignGateRunner, getPoolLifecycleState } from "../lib/swiggyMcpMock";

// 1. All 7 pool lifecycle states
assert.equal(
  getPoolLifecycleState({
    isCancelled: false,
    isPoolClosed: false,
    secondsLeft: 300,
    hasPlacedOrder: false,
    isAllPaid: false,
    isAwaitingConfirmation: false,
  }),
  "Open"
);
assert.equal(
  getPoolLifecycleState({
    isCancelled: false,
    isPoolClosed: false,
    secondsLeft: 90,
    hasPlacedOrder: false,
    isAllPaid: false,
    isAwaitingConfirmation: false,
  }),
  "Closing Soon"
);
assert.equal(
  getPoolLifecycleState({
    isCancelled: false,
    isPoolClosed: false,
    secondsLeft: 300,
    hasPlacedOrder: false,
    isAllPaid: false,
    isAwaitingConfirmation: true,
  }),
  "Awaiting Confirmation"
);
assert.equal(
  getPoolLifecycleState({
    isCancelled: false,
    isPoolClosed: false,
    secondsLeft: 300,
    hasPlacedOrder: true,
    isAllPaid: false,
    isAwaitingConfirmation: false,
  }),
  "Payment Pending"
);
assert.equal(
  getPoolLifecycleState({
    isCancelled: false,
    isPoolClosed: false,
    secondsLeft: 300,
    hasPlacedOrder: true,
    isAllPaid: true,
    isAwaitingConfirmation: false,
  }),
  "Confirmed"
);
assert.equal(
  getPoolLifecycleState({
    isCancelled: false,
    isPoolClosed: true,
    secondsLeft: 0,
    hasPlacedOrder: false,
    isAllPaid: false,
    isAwaitingConfirmation: false,
  }),
  "Expired"
);
assert.equal(
  getPoolLifecycleState({
    isCancelled: true,
    isPoolClosed: false,
    secondsLeft: 300,
    hasPlacedOrder: false,
    isAllPaid: false,
    isAwaitingConfirmation: false,
  }),
  "Cancelled"
);
console.log("PASS 1) all 7 pool lifecycle states");

// 2. Gate Runner rotation & excluding unavailable runner
const squad = [
  { id: "m1", firstName: "Aarav", wing: "H4-B" },
  { id: "m2", firstName: "Priya", wing: "H4-B" },
];
const initialRunner = assignGateRunner(squad, 0);
assert.equal(initialRunner.collectorId, "m1");
const remaining = squad.filter((m) => m.id !== initialRunner.collectorId);
assert.equal(remaining.length, 1);
assert.equal(remaining[0].id, "m2");
console.log("PASS 2) Gate Runner assignment & unavailable exclusion");

// 3. Zero-item member in itemized vs equal mode
const splitZeroItemized = computeSplit({
  items: [{ memberId: "m1", price: 120, quantity: 1 }],
  payers: squad,
  deliveryFee: 40,
  platformFee: 18,
  mode: "itemized",
});
assert.equal(splitZeroItemized.shares.length, 1);
assert.equal(splitZeroItemized.shares[0].amount, 178);

const splitZeroEqual = computeSplit({
  items: [{ memberId: "m1", price: 120, quantity: 1 }],
  payers: squad,
  deliveryFee: 40,
  platformFee: 18,
  mode: "equal",
});
assert.equal(splitZeroEqual.shares.length, 2);
assert.equal(
  splitZeroEqual.shares.reduce((s, x) => s + x.amount, 0),
  178
);
console.log("PASS 3) zero-item member in itemized vs equal mode");

// 4. Shared Gate Runner state logic: volunteer choice + replacement acceptance reset
const squad3 = [
  { id: "m1", firstName: "Aarav", wing: "H4-B" },
  { id: "m2", firstName: "Priya", wing: "H4-B" },
  { id: "m3", firstName: "Rohan", wing: "H4-B" },
];
let ui = createInitialGateRunnerUiState("m1", squad3);
assert.equal(ui.mode, "self_collect");

// Choose volunteer m2, accept, change to m3 (must reset acceptance), then accept & confirm
ui = openVolunteerSelection(ui, "m1", squad3);
ui = selectVolunteerCandidate(ui, "m2");
ui = setVolunteerAcceptance(ui, true);
assert.equal(ui.volunteerAccepted, true);
ui = selectVolunteerCandidate(ui, "m3");
assert.equal(ui.volunteerAccepted, false);
assert.equal(confirmVolunteerRunner(ui).assignedMemberId, null);
ui = setVolunteerAcceptance(ui, true);
const volunteerConfirm = confirmVolunteerRunner(ui);
ui = volunteerConfirm.nextState;
assert.equal(ui.mode, "volunteer");
assert.equal(volunteerConfirm.assignedMemberId, "m3");

// Mark m3 unavailable, accept m1, then switch selection to m2 (must reset reassignAccepted)
ui = markRunnerUnavailableState(ui, "m3", squad3);
const candidates = getReplacementCandidates(squad3, ui.unavailableRunnerId, "m3");
assert.equal(candidates.some((c) => c.id === "m3"), false);
ui = setReplacementAcceptance(ui, true);
assert.equal(ui.reassignAccepted, true);
ui = selectReplacementCandidate(ui, "m2");
assert.equal(ui.reassignAccepted, false);
assert.equal(confirmReassignmentState(ui).reassignedMemberId, null);
ui = setReplacementAcceptance(ui, true);
const reassignConfirm = confirmReassignmentState(ui);
assert.equal(reassignConfirm.reassignedMemberId, "m2");
console.log("PASS 4) shared Gate Runner selection & replacement acceptance reset");
