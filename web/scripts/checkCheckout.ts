import assert from "node:assert/strict";
import { computeSplit } from "../lib/splitMath";
import { formatPaymentStatus } from "../lib/swiggyMcpMock";

// 1. Unequal item prices + odd discount in itemized & equal modes
const payers = [
  { id: "m1", firstName: "Aarav", wing: "H4-B" },
  { id: "m2", firstName: "Priya", wing: "H4-B" },
  { id: "m3", firstName: "Rohan", wing: "H4-B" },
];
const unequalItems = [
  { memberId: "m1", price: 60, quantity: 1 },
  { memberId: "m2", price: 149, quantity: 1 },
  { memberId: "m3", price: 95, quantity: 2 },
];

for (const mode of ["itemized", "equal"] as const) {
  const res = computeSplit({
    items: unequalItems,
    payers,
    deliveryFee: 40,
    platformFee: 18,
    couponDiscount: 37,
    mode,
  });
  const totalSum = res.shares.reduce((s, x) => s + x.amount, 0);
  const deliverySum = res.shares.reduce((s, x) => s + x.deliveryFeeShare, 0);
  const platformSum = res.shares.reduce((s, x) => s + x.platformFeeShare, 0);
  assert.equal(totalSum, res.orderTotal);
  assert.equal(deliverySum, 40);
  assert.equal(platformSum, 18);
  if (mode === "itemized") {
    for (const s of res.shares) {
      assert.equal(
        s.amount,
        s.itemsTotal + s.deliveryFeeShare + s.platformFeeShare - s.discountShare
      );
    }
  }
}
console.log("PASS 1) unequal item prices + odd discount exact-sum rounding");

// 2. Changing membership recalculates shares cleanly
const reduced = computeSplit({
  items: unequalItems.filter((i) => i.memberId !== "m2"),
  payers: payers.filter((p) => p.id !== "m2"),
  deliveryFee: 40,
  platformFee: 18,
  couponDiscount: 20,
  mode: "itemized",
});
assert.equal(reduced.shares.length, 2);
assert.equal(
  reduced.shares.reduce((s, x) => s + x.amount, 0),
  reduced.orderTotal
);
console.log("PASS 2) membership change recalculates shares");

// 3. Payment state formatting: Pending, Paid, Failed, Expired
assert.equal(formatPaymentStatus("PENDING_PAYMENT"), "Pending");
assert.equal(formatPaymentStatus("PAID"), "Paid");
assert.equal(formatPaymentStatus("FAILED"), "Failed");
assert.equal(formatPaymentStatus("EXPIRED"), "Expired");
console.log("PASS 3) payment status labels (Pending, Paid, Failed, Expired)");
