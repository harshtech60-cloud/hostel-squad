# Hostel Squad (`web`)

Group order for a hostel wing: pooled fees, one gate drop, UPI split, dues ledger.

---

## 1. Hostel Squad

Next.js 16 App Router frontend for the Hostel Squad campus group-ordering prototype, built around the Swiggy Food MCP schema.

---

## 2. The Problem

Pilot survey (`n = 21`, convenience sample from college groups):
- **17/21** faced delays or awkwardness splitting bills.
- **16/21** cancelled an order under ₹120 because of fees.

---

## 3. What Is Real vs Simulated

- The Swiggy Food MCP layer is **SIMULATED** client-side in `lib/swiggyMcpMock.ts` and mirrors the official tool schema (`search_restaurants`, `search_menu`, `get_addresses`, `get_food_cart`, `update_food_cart`, `fetch_food_coupons`, `apply_food_coupon`, `place_food_order`, `check_payment_status`, `track_food_order`, `get_food_orders`).
- No backend, no database, no real payments.
- Cross-tab sync uses `BroadcastChannel` (`lib/squadSync.ts`) and works only inside one browser.

---

## 4. How It Differs from Swiggy's Existing Group Ordering

- Wing-level pooled gate drop
- Fee-pooling across wingmates
- UPI split with exact-sum rounding (`lib/splitMath.ts`)
- Dues ledger

---

## 5. How to Run

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:3000`, and `http://localhost:3000/?demo=1` for demo data.

---

## 6. Demo Script

1. Open `http://localhost:3000/?demo=1`.
2. Review **Step 1** (living setup, gate drop zone, `/join/...` tab sync, Blend Score).
3. Click **Load demo data** in the header to populate the cart, join the matching pool, and jump to **Step 3**.
4. Inspect **Step 3** (wing-matched pool and per-person fee savings).
5. On **Step 4**, toggle **Equal Split** / **Itemized Split**, apply a coupon, and place the order (or test **Simulate Timeout**).
6. Mark payers **Paid** and review the live tracker, **Gate Runner**, **Impact Receipt**, and **Squad Dues Ledger**.

---

## 7. Limitations and Production Path

- Realtime backend (e.g. WebSocket) for multi-device sync
- Real Swiggy MCP with OAuth (invite-only access)
- Host is payer of record for the consolidated cart
- College-email check via Swiggy Student Rewards

---

## 8. Prototype Scope

Do not deploy publicly: prototype is for the hackathon review only.
