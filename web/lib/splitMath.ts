export interface SplitPayer {
  id: string;
  firstName: string;
  wing: string;
}

export interface SplitItemLine {
  memberId: string;
  price: number;
  quantity: number;
}

export interface ComputeSplitInput {
  items: readonly SplitItemLine[];
  payers: readonly SplitPayer[];
  deliveryFee: number;
  platformFee: number;
  couponDiscount?: number;
  mode: "equal" | "itemized";
}

export interface SplitShare {
  payer: SplitPayer;
  itemsTotal: number;
  deliveryFeeShare: number;
  platformFeeShare: number;
  feeShare: number;
  discountShare: number;
  amount: number;
}

export interface ComputeSplitResult {
  itemTotal: number;
  deliveryFee: number;
  platformFee: number;
  totalFees: number;
  couponDiscount: number;
  orderTotal: number;
  shares: SplitShare[];
}

function distributeByLargestRemainder(exactValues: number[], targetSum: number): number[] {
  const n = exactValues.length;
  if (n === 0) return [];

  const floored = exactValues.map((val) => Math.max(0, Math.floor(val)));
  const remainders = exactValues.map((val, idx) => ({
    idx,
    rem: Math.max(0, val) - floored[idx],
  }));

  let diff = targetSum - floored.reduce((acc, v) => acc + v, 0);

  if (diff > 0) {
    remainders.sort((a, b) => b.rem - a.rem || a.idx - b.idx);
    for (let i = 0; i < diff; i += 1) {
      floored[remainders[i % n].idx] += 1;
    }
  } else if (diff < 0) {
    remainders.sort((a, b) => a.rem - b.rem || a.idx - b.idx);
    let idx = 0;
    while (diff < 0 && floored.some((v) => v > 0)) {
      const targetIdx = remainders[idx % n].idx;
      if (floored[targetIdx] > 0) {
        floored[targetIdx] -= 1;
        diff += 1;
      }
      idx += 1;
    }
  }

  return floored;
}

/**
 * Single source of truth for splitting squad food orders in integer rupees.
 * - "equal" mode: splits across all payers.
 * - "itemized" mode: splits fees/discounts only across payers with >= 1 item.
 */
export function computeSplit({
  items,
  payers,
  deliveryFee,
  platformFee,
  couponDiscount = 0,
  mode,
}: ComputeSplitInput): ComputeSplitResult {
  const itemTotal = items.reduce(
    (sum, line) => sum + Math.round(line.price * Math.max(0, line.quantity)),
    0
  );
  const safeDeliveryFee = Math.max(0, Math.round(deliveryFee));
  const safePlatformFee = Math.max(0, Math.round(platformFee));
  const totalFees = safeDeliveryFee + safePlatformFee;
  const safeDiscount = Math.max(0, Math.min(itemTotal + totalFees, Math.round(couponDiscount)));
  const orderTotal = Math.max(0, itemTotal + totalFees - safeDiscount);

  const itemsByMember = new Map<string, number>();
  for (const line of items) {
    if (line.quantity <= 0) continue;
    itemsByMember.set(
      line.memberId,
      (itemsByMember.get(line.memberId) ?? 0) + Math.round(line.price * line.quantity)
    );
  }

  const activePayers =
    mode === "itemized"
      ? payers.filter((p) => (itemsByMember.get(p.id) ?? 0) > 0)
      : [...payers];

  const n = activePayers.length;
  if (n === 0) {
    return {
      itemTotal,
      deliveryFee: safeDeliveryFee,
      platformFee: safePlatformFee,
      totalFees,
      couponDiscount: safeDiscount,
      orderTotal,
      shares: [],
    };
  }

  const exactDeliveryFees = activePayers.map(() => safeDeliveryFee / n);
  const deliveryFeeShares = distributeByLargestRemainder(exactDeliveryFees, safeDeliveryFee);

  const exactPlatformFees = activePayers.map(() => safePlatformFee / n);
  const platformFeeShares = distributeByLargestRemainder(exactPlatformFees, safePlatformFee);

  const exactDiscounts = activePayers.map(() => safeDiscount / n);
  const discountShares = distributeByLargestRemainder(exactDiscounts, safeDiscount);

  let finalAmounts: number[];
  if (mode === "equal") {
    finalAmounts = distributeByLargestRemainder(
      activePayers.map(() => orderTotal / n),
      orderTotal
    );
  } else {
    // Clamp any discount exceeding a payer's gross (items + delivery + platform)
    // and redistribute excess discount so amount === items + delivery + platform - discount.
    let excessDiscount = 0;
    const grossPerPayer = activePayers.map(
      (payer, idx) =>
        (itemsByMember.get(payer.id) ?? 0) +
        deliveryFeeShares[idx] +
        platformFeeShares[idx]
    );
    for (let i = 0; i < n; i += 1) {
      if (discountShares[i] > grossPerPayer[i]) {
        excessDiscount += discountShares[i] - grossPerPayer[i];
        discountShares[i] = grossPerPayer[i];
      }
    }
    let safety = 0;
    while (excessDiscount > 0 && safety < n * 1000) {
      let progressed = false;
      for (let i = 0; i < n && excessDiscount > 0; i += 1) {
        if (discountShares[i] < grossPerPayer[i]) {
          discountShares[i] += 1;
          excessDiscount -= 1;
          progressed = true;
        }
      }
      if (!progressed) break;
      safety += 1;
    }
    finalAmounts = grossPerPayer.map((gross, idx) => gross - discountShares[idx]);
  }

  const shares: SplitShare[] = activePayers.map((payer, idx) => ({
    payer,
    itemsTotal: itemsByMember.get(payer.id) ?? 0,
    deliveryFeeShare: deliveryFeeShares[idx],
    platformFeeShare: platformFeeShares[idx],
    feeShare: deliveryFeeShares[idx] + platformFeeShares[idx],
    discountShare: discountShares[idx],
    amount: finalAmounts[idx],
  }));

  if (process.env.NODE_ENV !== "production") {
    const shareSum = shares.reduce((acc, s) => acc + s.amount, 0);
    if (shareSum !== orderTotal) {
      throw new Error(
        `Split invariant violated: shareSum (${shareSum}) !== orderTotal (${orderTotal})`
      );
    }
  }

  return {
    itemTotal,
    deliveryFee: safeDeliveryFee,
    platformFee: safePlatformFee,
    totalFees,
    couponDiscount: safeDiscount,
    orderTotal,
    shares,
  };
}
