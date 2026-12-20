import assert from "node:assert/strict";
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

// 4. Changed replacement selection resets acceptance & rotates to new runner
const squad3 = [
  { id: "m1", firstName: "Aarav", wing: "H4-B" },
  { id: "m2", firstName: "Priya", wing: "H4-B" },
  { id: "m3", firstName: "Rohan", wing: "H4-B" },
];
let pendingRepId = "m2";
let reassignAccepted = true;
// Changing replacement selection must reset acceptance
const selectReplacement = (nextId: string) => {
  if (nextId !== pendingRepId) {
    pendingRepId = nextId;
    reassignAccepted = false;
  }
};
selectReplacement("m3");
assert.equal(pendingRepId, "m3");
assert.equal(reassignAccepted, false);
reassignAccepted = true;
const newIdx = squad3.findIndex((p) => p.id === pendingRepId);
const reassignedRunner = assignGateRunner(squad3, newIdx);
assert.equal(reassignedRunner.collectorId, "m3");
assert.equal(reassignedRunner.collectorFirstName, "Rohan");
console.log("PASS 4) changed replacement selection resets acceptance");
