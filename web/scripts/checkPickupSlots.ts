import assert from "node:assert/strict";
import { computeSplit } from "../lib/splitMath";
import {
  OPEN_WING_POOLS,
  doPickupWindowsOverlap,
  findCompatiblePools,
  getCampusLocalTimeParts,
  getNextAvailablePickupWindow,
  isSlotWithinPickupHours,
} from "../lib/swiggyMcpMock";

// 1. Overlapping pickup windows
assert.equal(doPickupWindowsOverlap("lunch_1pm", "lunch_130pm"), true);
assert.equal(doPickupWindowsOverlap("lunch_130pm", "lunch_1pm"), true);
assert.equal(doPickupWindowsOverlap("now", "lunch_1pm"), false);
assert.equal(doPickupWindowsOverlap("lunch_1pm", "night_1030pm"), false);
console.log("PASS 1) doPickupWindowsOverlap");

// 2. Respecting configured campus pickup hours (including ASAP + overnight)
assert.equal(isSlotWithinPickupHours("night_1030pm", "08:00 AM – 11:30 PM"), true);
assert.equal(isSlotWithinPickupHours("night_1030pm", "08:00 AM – 10:00 PM"), false);
assert.equal(isSlotWithinPickupHours("night_1030pm", "07:00 AM – 02:00 AM"), true);
// ASAP ("now") checks against campus-local time (nowMinutes)
assert.equal(isSlotWithinPickupHours("now", "08:00 AM – 10:00 PM", 13 * 60), true);
assert.equal(isSlotWithinPickupHours("now", "08:00 AM – 10:00 PM", 23 * 60), false);
assert.equal(isSlotWithinPickupHours("now", "07:00 AM – 02:00 AM", 1 * 60 + 30), true);
assert.equal(isSlotWithinPickupHours("now", "07:00 AM – 02:00 AM", 4 * 60), false);
console.log("PASS 2) isSlotWithinPickupHours");

// 3. findCompatiblePools matches overlapping windows and respects campus hours
const lunchMatches = findCompatiblePools(OPEN_WING_POOLS, {
  wing: "Hostel H4 - Wing B",
  addressId: "addr_hostel_main_gate",
  pickupWindow: "lunch_130pm",
  campusPickupHours: "07:00 AM – 02:00 AM",
});
assert.equal(lunchMatches.some((p) => p.poolId === "pool_paratha_h4"), true);

const restrictedNightMatches = findCompatiblePools(OPEN_WING_POOLS, {
  wing: "Sunrise PG - North Lane",
  addressId: "addr_pg_caretaker",
  pickupWindow: "night_1030pm",
  campusPickupHours: "08:00 AM – 10:00 PM",
});
assert.equal(restrictedNightMatches.length, 0);
console.log("PASS 3) findCompatiblePools overlap & campus hours");

// 4. Recalculating shares when a member leaves or coupon changes the total
const payers3 = [
  { id: "m1", firstName: "Aarav", wing: "H4-B" },
  { id: "m2", firstName: "Priya", wing: "H4-B" },
  { id: "m3", firstName: "Rohan", wing: "H4-B" },
];
const items3 = [
  { memberId: "m1", price: 100, quantity: 1 },
  { memberId: "m2", price: 110, quantity: 1 },
  { memberId: "m3", price: 90, quantity: 1 },
];

const beforeLeave = computeSplit({
  items: items3,
  payers: payers3,
  deliveryFee: 40,
  platformFee: 18,
  couponDiscount: 0,
  mode: "itemized",
});
assert.equal(beforeLeave.orderTotal, 358);
assert.equal(
  beforeLeave.shares.reduce((s, x) => s + x.amount, 0),
  358
);

// Member m3 leaves and coupon 40 is applied
const afterLeaveAndCoupon = computeSplit({
  items: items3.filter((i) => i.memberId !== "m3"),
  payers: payers3.filter((p) => p.id !== "m3"),
  deliveryFee: 40,
  platformFee: 18,
  couponDiscount: 40,
  mode: "itemized",
});
assert.equal(afterLeaveAndCoupon.orderTotal, 228);
assert.equal(afterLeaveAndCoupon.shares.length, 2);
assert.equal(
  afterLeaveAndCoupon.shares.reduce((s, x) => s + x.amount, 0),
  228
);
console.log("PASS 4) share recalculation on member leave & coupon change");

// 5. Closed gates, current time, next-day date & campus timezone
const todaySlot = getNextAvailablePickupWindow("01:00 PM – 11:00 PM", 10 * 60, "now", "2026-12-20");
assert.equal(todaySlot?.id, "lunch_1pm");
assert.equal(todaySlot?.isNextDay, false);

assert.equal(getNextAvailablePickupWindow("08:00 AM – 09:00 AM", 10 * 60, "now", "2026-12-20"), null);

// At 3:00 PM (15:00), 1:00 PM & 1:15 PM have already passed today; must suggest tomorrow with date
const nextDaySlot = getNextAvailablePickupWindow(
  "08:00 AM – 06:00 PM",
  20 * 60,
  "now",
  "2026-12-20"
);
assert.equal(nextDaySlot?.id, "lunch_1pm");
assert.equal(nextDaySlot?.isNextDay, true);
assert.equal(nextDaySlot?.dateLabel, "Dec 21");
assert.equal(nextDaySlot?.displayLabel, "1:00–1:30 PM (Tomorrow, Dec 21)");

// Campus timezone conversion (UTC 14:50 -> IST 20:20)
const istParts = getCampusLocalTimeParts("Asia/Kolkata", new Date("2026-12-20T14:50:00Z"));
assert.equal(istParts.minutes, 20 * 60 + 20);
assert.equal(istParts.dateIso, "2026-12-20");
console.log("PASS 5) closed gates, next-day date & campus timezone");
