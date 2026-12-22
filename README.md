# Hostel Squad — Campus Group Food Ordering

**Group ordering built for hostel wings and PG/flat clusters:** discover nearby wing-pools before building a cart, drop orders at one approved campus gate, split the exact bill via UPI, and coordinate Campus Gate Pickup.

---

## The Problem

Solo food ordering on college campuses breaks down on small late-night and mealtime orders:
- **High fee-to-order ratio:** In our pilot survey (`n = 21`, convenience sample from college groups), **16/21** students cancelled an order under ₹120 because of delivery and platform fees.
- **Messy group bill splitting:** **17/21** students faced delays, awkwardness, or forgotten payments when splitting group bills.
- **Campus gate congestion:** Separate orders cause multiple riders to wait outside hostel gates instead of batching drops at one approved perimeter point.

---

## The Solution

**Hostel Squad** coordinates one consolidated restaurant order per hostel wing or PG/flat cluster around the **Swiggy Food MCP** schema:

1. **Discover or Start a Pool (`Step 1`):** Choose **Hostel Wing** or **PG / Flat**, select an approved **Campus Gate Drop Zone** (first name + wing only; room numbers are never stored) with configurable pickup hours, pick a **Campus Pickup Slot** (ASAP or overlapping time windows), and join a compatible nearby pool or start a new one.
2. **Shared Group Cart (`Step 2`):** Switch between squad members to add dishes into one host cart (`update_food_cart`), search menus (`search_menu`), and check/apply coupons (`fetch_food_coupons`, `apply_food_coupon`).
3. **Wing-Pool Fee Splitting (`Step 3`):** Pool delivery (`₹40`) and platform (`₹18`) fees across all active payers, track the pool lifecycle state (`Open`, `Closing Soon`, `Awaiting Confirmation`, `Payment Pending`, `Confirmed`, `Expired`, `Cancelled`), and view **Solo vs Squad** per-person savings.
4. **Exact UPI Split & Campus Gate Pickup (`Step 4`):** Default to **Itemized Split** (with **Equal Split** for shared meals) powered by `computeSplit` largest-remainder rounding, freeze the reviewed total before simulated UPI placement, handle `GATEWAY_TIMEOUT` safely via `get_food_orders`, and track the 6-stage pickup timeline (`Confirmed → Preparing → On the Way → Arriving at Gate → Ready for Pickup → Collected`) with **Voluntary Gate Runner** or **Self-Collection** and **Individually Labelled Meals**.

---

## Examples

- **Fee-Splitting Math (`₹58` total fees = `₹40` delivery + `₹18` platform):**
  - Ordering solo adds `₹58` in fees to one student's bill.
  - Pooling across **3 payers** reduces the fee share to ~`₹19–₹20` per person (`₹38.67` saved per person).
  - Pooling across **6 payers** (3 squad members + 3 wingmates) reduces the fee share to ~`₹9–₹10` per person (`₹48.33` saved per person).
- **Exact-Sum Rounding (`web/lib/splitMath.ts`):**
  - With 3 payers, `₹300` in items, `₹58` in fees, and an odd `₹37` coupon (`Order Total = ₹321`):
    - **Equal Split:** `[107, 107, 107]` → sums to `₹321`
    - **Itemized Split (`₹100 / ₹110 / ₹90`):** `[107, 117, 97]` → sums to `₹321`

---

## How to Run

### Live Prototype (Railway)
- **Student App:** [https://web-production-5b806806.up.railway.app](https://web-production-5b806806.up.railway.app)
- **Demo Mode (`?demo=1`):** [https://web-production-5b806806.up.railway.app/?demo=1](https://web-production-5b806806.up.railway.app/?demo=1)
- Apps Walkthrough Video - https://youtu.be/nWrmyPNbaNA

### Run Locally
```bash
cd web
npm install
npm run dev
```
- Open `http://localhost:3000` for the clean student experience.
- Open `http://localhost:3000/?demo=1` (or click **Demo Mode** in the top header) to reveal **Load demo data**, **Swiggy MCP Inspector**, **Ops View**, research evidence chips, and simulation controls.

### Run All Verification Tests
```bash
cd web
npm test
```
Runs `checkSplit.ts`, `checkPickupSlots.ts`, `checkCheckout.ts`, and `checkLifecycleAndRunner.ts` covering exact-sum split rounding, pickup slot hours (including ASAP + overnight), checkout freeze/re-review, and Gate Runner / lifecycle transitions.

---

## 90-Second Hackathon Walkthrough

1. **0:00–0:15 — Discover Nearby Pools (`Step 1`):** Open `/?demo=1` on desktop (`>= 1024px`). Select **Hostel Wing** or **PG / Flat**, pick an approved **Campus Gate Drop Zone** (with gate-only delivery instructions and configurable pickup hours), and choose a **Campus Pickup Slot**. View compatible pools showing member count, fee share, closing time, and per-person savings.
2. **0:15–0:30 — Load Demo or Build Cart (`Step 2`):** Click **Load demo data** in the header (or click **Join Pool & Build Cart** on any pool card). Switch between squad members to add dishes into the single shared cart and check eligible coupons.
3. **0:30–0:45 — Wing-Pool & Lifecycle (`Step 3`):** Inspect the **Solo vs Squad** per-person fee savings (`₹40` delivery + `₹18` platform fee split across active payers) and the pool lifecycle badge (`Open`, `Closing Soon`, `Expired`, etc.).
4. **0:45–1:10 — Review, Freeze & Simulated Pay (`Step 4`):** Toggle **Equal Split** vs **Itemized Split** (`computeSplit` guarantees exact integer-rupee sums). Apply a coupon to see totals recalculate and require re-confirmation. Confirm the frozen total and click **Place Squad Order (Simulated)**.
5. **1:10–1:30 — Campus Gate Pickup & MCP Inspector:** Mark members **Paid**, step through the 6-stage pickup timeline (`Confirmed → Preparing → On the Way → Arriving at Gate → Ready for Pickup → Collected`) using **Fast-forward demo**, inspect **Individually Labelled Meals**, test **Voluntary Gate Runner** vs **Self-Collection**, and watch live JSON payloads in the **Swiggy MCP Inspector**.

---

## Technology Used

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Framework** | Next.js 16 (App Router) | Routing (`/`, `/join/[code]`), SSR/static optimization |
| **UI & Styling** | React 19, TypeScript, Tailwind CSS v4 | Responsive mobile/desktop UI, `data-theme="midnight"` tokens |
| **QR Generation** | `qrcode` | Client-side scannable squad invite QR codes |
| **Tab Sync** | `BroadcastChannel` + `localStorage` | Same-browser live sync between host and `/join/[code]` tabs |
| **MCP Simulation** | `web/lib/swiggyMcpMock.ts` | Client-side simulation mirroring 11 Swiggy Food MCP tools |
| **Split Math** | `web/lib/splitMath.ts` | Pure largest-remainder integer-rupee split with dev invariant |
| **Hosting** | Railway | Live production deployment (`web-production-5b806806.up.railway.app`) |

---

## What Is Simulated

- **Swiggy Food MCP Layer (`web/lib/swiggyMcpMock.ts`):** Labeled *"Simulated, mirrors official schema"*. Mirrors 11 Food MCP tools (`search_restaurants`, `search_menu`, `get_addresses`, `get_food_cart`, `update_food_cart`, `fetch_food_coupons`, `apply_food_coupon`, `place_food_order`, `check_payment_status`, `track_food_order`, `get_food_orders`) in-memory with 400–800 ms simulated latency.
- **Simulated Payments & Tracking:** Payment status transitions (`Pending`, `Paid`, `Failed`, `Expired`), arrival alerts, and gate delay simulations run entirely in-app with no external UPI launching, no real UPI charges, and no live courier tracking.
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
