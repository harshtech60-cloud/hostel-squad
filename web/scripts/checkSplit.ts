import assert from "node:assert/strict";
import { computeSplit, type SplitItemLine, type SplitPayer } from "../lib/splitMath";

function makePayers(count: number): SplitPayer[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `m_${idx + 1}`,
    firstName: `Member${idx + 1}`,
    wing: "Hostel H4 - Wing B",
  }));
}

function makeItems(payers: readonly SplitPayer[], prices: number[]): SplitItemLine[] {
  return payers.map((payer, idx) => ({
    memberId: payer.id,
    price: prices[idx % prices.length],
    quantity: 1,
  }));
}

interface TestCase {
  name: string;
  payerCount: number;
  prices: number[];
  deliveryFee: number;
  platformFee: number;
  couponDiscount: number;
}

const cases: TestCase[] = [
  {
    name: "a) 6 payers, coupon 0",
    payerCount: 6,
    prices: [60, 75, 85, 95, 110, 120],
    deliveryFee: 40,
    platformFee: 18,
    couponDiscount: 0,
  },
  {
    name: "b) 6 payers, coupon 50",
    payerCount: 6,
    prices: [60, 75, 85, 95, 110, 120],
    deliveryFee: 40,
    platformFee: 18,
    couponDiscount: 50,
  },
  {
    name: "c) 3 payers, coupon 37 (odd)",
    payerCount: 3,
    prices: [100, 110, 90],
    deliveryFee: 40,
    platformFee: 18,
    couponDiscount: 37,
  },
  {
    name: "d) 1 payer, coupon 20",
    payerCount: 1,
    prices: [150],
    deliveryFee: 40,
    platformFee: 18,
    couponDiscount: 20,
  },
  {
    name: "e) coupon larger than item total (clamp, no negative shares)",
    payerCount: 3,
    prices: [40, 45, 50],
    deliveryFee: 40,
    platformFee: 18,
    couponDiscount: 500,
  },
  {
    name: "f) 2 payers (₹100 and ₹103), fees ₹40 + ₹18, discount ₹1",
    payerCount: 2,
    prices: [100, 103],
    deliveryFee: 40,
    platformFee: 18,
    couponDiscount: 1,
  },
];

for (const tc of cases) {
  const payers = makePayers(tc.payerCount);
  const items = makeItems(payers, tc.prices);

  for (const mode of ["itemized", "equal"] as const) {
    const res = computeSplit({
      items,
      payers,
      deliveryFee: tc.deliveryFee,
      platformFee: tc.platformFee,
      couponDiscount: tc.couponDiscount,
      mode,
    });

    const sum = res.shares.reduce((acc, s) => acc + s.amount, 0);
    assert.equal(
      sum,
      res.orderTotal,
      `${tc.name} [${mode}]: sum ${sum} !== orderTotal ${res.orderTotal}`
    );
    for (const s of res.shares) {
      assert.ok(s.amount >= 0, `${tc.name} [${mode}]: negative share ${s.amount}`);
      if (mode === "itemized") {
        const expected =
          s.itemsTotal + s.deliveryFeeShare + s.platformFeeShare - s.discountShare;
        assert.equal(
          s.amount,
          expected,
          `${tc.name} [itemized]: ${s.amount} !== ${s.itemsTotal} + ${s.deliveryFeeShare} + ${s.platformFeeShare} - ${s.discountShare}`
        );
      }
    }
    console.log(
      `PASS ${tc.name} [${mode}] -> orderTotal=₹${res.orderTotal}, shares=[${res.shares
        .map((s) => s.amount)
        .join(", ")}], sum=₹${sum}`
    );
  }
}
