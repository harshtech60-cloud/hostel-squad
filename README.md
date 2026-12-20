# Hostel Squad — Campus Group Food Ordering

**Group ordering built for hostel wings and PG/flat clusters:** discover nearby wing-pools before building a cart, drop orders at one approved campus gate, split the exact bill via UPI, and coordinate Campus Gate Pickup.

---

## How to Run

### Live Prototype (Railway)
- **Student App:** [https://web-production-5b806806.up.railway.app](https://web-production-5b806806.up.railway.app)
- **Demo Mode (`?demo=1`):** [https://web-production-5b806806.up.railway.app/?demo=1](https://web-production-5b806806.up.railway.app/?demo=1)

### Run Locally
```bash
cd web
npm install
npm run dev
```
- Open `http://localhost:3000` for the clean student experience.
- Open `http://localhost:3000/?demo=1` (or click **Demo Mode** in the top header) to reveal **Load demo data**, **Swiggy MCP Inspector**, **Ops View**, research evidence chips, and simulation controls.

---

## 90-Second Hackathon Walkthrough

1. **0:00–0:15 — Discover Nearby Pools (`Step 1`):** Open `/?demo=1` on desktop (`>= 1024px`). Select **Hostel Wing** or **PG / Flat**, pick an approved **Campus Gate Drop Zone** (with gate-only delivery instructions and configurable pickup hours), and choose a **Campus Pickup Slot**. View compatible pools showing member count, fee share, closing time, and per-person savings.
2. **0:15–0:30 — Load Demo or Build Cart (`Step 2`):** Click **Load demo data** in the header (or click **Join Pool & Build Cart** on any pool card). Switch between squad members to add dishes into the single shared cart and check eligible coupons.
3. **0:30–0:45 — Wing-Pool & Lifecycle (`Step 3`):** Inspect the **Solo vs Squad** per-person fee savings (`₹40` delivery + `₹18` platform fee split across active payers) and the pool lifecycle badge (`Open`, `Closing Soon`, `Expired`, etc.).
4. **0:45–1:10 — Review, Freeze & Simulated Pay (`Step 4`):** Toggle **Equal Split** vs **Itemized Split** (`computeSplit` guarantees exact integer-rupee sums). Apply a coupon to see totals recalculate and require re-confirmation. Confirm the frozen total and click **Place Squad Order (Simulated)**.
5. **1:10–1:30 — Campus Gate Pickup & MCP Inspector:** Mark members **Paid**, step through the 6-stage pickup timeline (`Confirmed → Preparing → On the Way → Arriving at Gate → Ready for Pickup → Collected`) using **Fast-forward demo**, inspect **Individually Labelled Meals**, test **Voluntary Gate Runner** vs **Self-Collection**, and watch live JSON payloads in the **Swiggy MCP Inspector**.

---

## What Is Simulated

- **Swiggy Food MCP Layer (`web/lib/swiggyMcpMock.ts`):** Labeled *"Simulated, mirrors official schema"*. Mirrors 11 Food MCP tools (`search_restaurants`, `search_menu`, `get_addresses`, `get_food_cart`, `update_food_cart`, `fetch_food_coupons`, `apply_food_coupon`, `place_food_order`, `check_payment_status`, `track_food_order`, `get_food_orders`) in-memory with 400–800 ms simulated latency.
- **Simulated Payments & Tracking:** `upi://pay?...` intent links, payment status transitions (`Pending`, `Paid`, `Failed`, `Expired`), arrival alerts, and gate delay simulations run locally with no real UPI charges or live courier tracking.
- **Same-Browser Tab Sync (`web/lib/squadSync.ts`):** Uses `BroadcastChannel('hostel-squad-sync')` with `localStorage` fallback to sync `/join/[code]` tabs within the same browser.
- **Campus Features (Proposed Prototype Features):** Approved gate pickup hours, Voluntary Gate Runner / Self-Collection, Pickup Slots, Weekly Budget Guardrail, and Squad Dues Ledger are proposed campus UX extensions.

---

## What Requires Real Swiggy Integration

- **OAuth & Live Swiggy MCP Servers:** Production requires authenticated Swiggy MCP access (`https://mcp.swiggy.com/food`) via OAuth (invite-only).
- **Real Payments & Order Execution:** Live `place_food_order`, `check_payment_status`, and `track_food_order` calls against Swiggy's checkout/PAAS backend, with the host acting as payer of record.
- **Student Verification:** Replacing the simulated `.ac.in` / `.edu` / `.edu.in` suffix check with Swiggy Student Rewards authentication.

---

## Known Limitations

- **Single-Browser Sync Only:** `BroadcastChannel` does not sync across separate phones; production requires a realtime backend (e.g. WebSocket).
- **No Persistent Database:** Carts, dues ledger entries, and order history reset on page refresh (aside from `localStorage` tab-sync metadata).
- **Local Turbopack Note:** On Node `26.8.1` in restricted sandboxes, `next build` uses `--webpack` (`npx next build --webpack`) due to Turbopack child-process loopback TCP restrictions.
