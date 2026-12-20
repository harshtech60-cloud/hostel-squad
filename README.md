# Hostel Squad

Group order for a hostel wing: pooled fees, one gate drop, UPI split, dues ledger.

---

## 1. Hostel Squad

Hostel Squad is a campus group-ordering prototype built around Swiggy's Food MCP schema so students in a hostel wing or PG/flat cluster can pool one restaurant order, drop it at one verified gate, split the exact bill via UPI, and track carried-over dues.

---

## 2. The Problem

In our pilot survey (`n = 21`, convenience sample from college groups):
- **17/21** faced delays or awkwardness splitting bills.
- **16/21** cancelled an order under ₹120 because of fees.

---

## 3. What Is Real vs Simulated

- **Simulated Swiggy Food MCP Layer:** The Swiggy Food MCP layer is **SIMULATED** client-side in `web/lib/swiggyMcpMock.ts` and mirrors the official tool schema (`search_restaurants`, `search_menu`, `get_addresses`, `get_food_cart`, `update_food_cart`, `fetch_food_coupons`, `apply_food_coupon`, `place_food_order`, `check_payment_status`, `track_food_order`, `get_food_orders`).
- **No Backend / No Real Payments:** There is no backend server, no database, and no real UPI payment processing.
- **Same-Browser Tab Sync:** Cross-tab sync uses `BroadcastChannel` (with a `localStorage` fallback) and works only inside one browser.
- **Deterministic Math & Rules:** `computeSplit` (`web/lib/splitMath.ts`) runs exact largest-remainder integer-rupee rounding; restaurant ranking (`computeBlendScore`) is deterministic rule-based scoring, not AI.

---

## 4. How It Differs from Swiggy's Existing Group Ordering

- **Wing-level pooled gate drop:** Batches neighbors in the same hostel wing or PG/flat cluster into one gate drop zone instead of separate deliveries.
- **Fee-pooling:** Splits delivery and platform fees across all active payers in the pool.
- **UPI split with exact-sum rounding:** Uses `computeSplit` with largest-remainder rounding so member shares always sum exactly to the order total across equal and itemized modes.
- **Dues ledger:** Tracks unpaid shares across orders so the host does not lose track when a friend settles late.

---

## 5. How to Run

```bash
cd web
npm install
npm run dev
```

- Open `http://localhost:3000`
- Open `http://localhost:3000/?demo=1` to reveal the **Load demo data** button in the header.

---

## 6. Demo Script

1. Open `http://localhost:3000/?demo=1` (desktop view shows the **Swiggy MCP Inspector** side panel).
2. On **Step 1**, choose **Hostel Wing** or **PG / Flat**, pick a gate drop zone, optionally open `/join/...` in another tab of the same browser to add a friend, and review the Blend Score rankings.
3. Click **Load demo data** in the header (or select a restaurant and add dishes on **Step 2**) to jump to **Step 3** with a populated cart and matching wing-pool.
4. On **Step 3**, toggle joining the restaurant- and wing-matched pool and inspect the **Solo vs Squad** per-person fee savings.
5. On **Step 4**, switch between **Equal Split** and **Itemized Split**, optionally apply an eligible coupon (`Coupon -₹X`), confirm the order, and click **Place Squad Order via Food MCP** (or **Simulate Timeout** to demonstrate `get_food_orders` recovery).
6. Mark payers **Paid** to see **All Paid**, the live order tracker, **Gate Runner** handover PIN, **Impact Receipt**, and **Squad Dues Ledger**.

---

## 7. Limitations and Production Path

- **Realtime backend:** Replace `BroadcastChannel` with a realtime backend (e.g. WebSocket) for true multi-device sync across phones.
- **Real Swiggy MCP with OAuth:** Connect to live Swiggy MCP endpoints using OAuth (invite-only access).
- **Host as payer of record:** In the prototype and single-cart flow, the host places the consolidated order on one account and collects shares via UPI.
- **College-email check via Student Rewards:** Replace the simulated `.ac.in` / `.edu` / `.edu.in` suffix check with Swiggy Student Rewards authentication.

---

## 8. Prototype Scope

Do not deploy publicly: this prototype is for hackathon review only.
