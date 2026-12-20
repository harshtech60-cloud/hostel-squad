# Hostel Squad — Campus Group Food Ordering

**Group ordering built for hostel wings and PG/flat clusters:** pool delivery and platform fees across neighbors, drop orders at one verified campus gate, split the exact bill via UPI, and track carried-over dues.

---

## The Problem

Solo food ordering on college campuses breaks down on small late-night and mealtime orders:
- **High fee-to-order ratio:** In our pilot survey (`n = 21`, convenience sample from college groups), **16/21** students cancelled an order under ₹120 because of delivery and platform fees.
- **Messy group bill splitting:** **17/21** students faced delays, awkwardness, or forgotten payments when splitting group bills.
- **Gate congestion:** Multiple riders waiting at hostel gates for separate students increases wait times for everyone.

---

## The Solution

**Hostel Squad** coordinates one consolidated restaurant order per hostel wing or PG/flat cluster around the **Swiggy Food MCP** schema:

1. **Squad & Gate Setup (`Step 1`):** Switch between **Hostel Wing** and **PG / Flat**, pick a verified gate drop zone (first name + wing only; room numbers are never stored), share a QR/tab invite link (`/join/[code]`), and rank campus restaurants using a deterministic **Blend Score** across diet, budget cap, and mood.
2. **Shared Group Cart (`Step 2`):** Switch between squad members to add dishes into one host cart (`update_food_cart`), search the menu (`search_menu`), and check/apply Food MCP coupons (`fetch_food_coupons`, `apply_food_coupon`).
3. **Wing-Pool Fee Splitting (`Step 3`):** Join an open Wing-Pool matched to **both your selected restaurant and your wing** (or start a squad-only pool). Pooled wingmates' items merge into the single host cart, splitting the ₹40 delivery + ₹18 platform fee across all active payers.
4. **Exact UPI Split & Live Tracking (`Step 4`):** Toggle **Equal Split** or **Itemized Split** powered by `computeSplit` (largest-remainder integer-rupee rounding so shares always sum exactly to the order total), confirm the order, handle `GATEWAY_TIMEOUT` safely via `get_food_orders`, and follow tool-driven delivery stages (`Confirmed → Kitchen Preparing → Out to Gate Drop Zone → Handed to Gate Runner`).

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

## How to Open the App

### Option 1: Live Deployed App (Netlify)
- **Standard App:** [https://hostel-squad-campus.netlify.app](https://hostel-squad-campus.netlify.app)
- **With Demo Preload Button (`?demo=1`):** [https://hostel-squad-campus.netlify.app/?demo=1](https://hostel-squad-campus.netlify.app/?demo=1)

*(Note: If the Netlify project is set to Private in the Netlify dashboard, sign in to Netlify or run locally via Option 2.)*

### Option 2: Run Locally
```bash
cd web
npm install
npm run dev
```
- Open `http://localhost:3000`
- Open `http://localhost:3000/?demo=1` to reveal the **Load demo data** button in the header.

---

## How to Use It

1. **Open the app** at [https://hostel-squad-campus.netlify.app/?demo=1](https://hostel-squad-campus.netlify.app/?demo=1) (or `http://localhost:3000/?demo=1`) on desktop (`>= 1024px`) to see the app alongside the live **Swiggy MCP Inspector** side panel.
2. **Configure Step 1 (`Squad`):** Choose **Hostel Wing** or **PG / Flat**, select a gate drop zone, and optionally open the `/join/...` link in another tab of the same browser to add a friend's preferences via `BroadcastChannel`.
3. **Preload or Build Cart (`Step 2`):** Click **Load demo data** in the header (to fill 4 items across 3 members on the top-Blend restaurant, join the matching pool, and jump to Step 3), or pick any restaurant and add dishes manually.
4. **Join a Wing-Pool (`Step 3`):** Join the restaurant- and wing-matched pool (or start a squad-only pool if none is open) and inspect the **Solo vs Squad** per-person savings.
5. **Split, Apply Coupon & Place Order (`Step 4`):** Switch between **Equal Split** and **Itemized Split**, optionally apply an eligible coupon (`Coupon -₹X`), confirm the order, and click **Place Squad Order via Food MCP** (or **Simulate Timeout** to test `get_food_orders` recovery).
6. **Track & Settle:** Mark payers **Paid**, watch the tool-driven tracker advance (or click **Fast-forward demo**), rotate the **Gate Runner** (`Beyond MCP`), and settle balances in the **Squad Dues Ledger**. Toggle **🌙 Beyond MCP** in the header for Midnight Mode.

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
| **Hosting** | Netlify (`@netlify/plugin-nextjs`) | Continuous deployment from `main` |

---

## What Is Simulated vs. Production Path

- **Simulated Client-Side:** All 11 Swiggy Food MCP tools (`search_restaurants`, `search_menu`, `get_addresses`, `get_food_cart`, `update_food_cart`, `fetch_food_coupons`, `apply_food_coupon`, `place_food_order`, `check_payment_status`, `track_food_order`, `get_food_orders`) run in-memory with 400–800 ms simulated latency. There is no backend database, no real UPI payment processing, and `BroadcastChannel` syncs only across tabs of the same browser.
- **Production Path:** Connect to live Swiggy MCP endpoints via OAuth (invite-only access), add a WebSocket/realtime backend for multi-device sync, verify students via Swiggy Student Rewards, and keep the host as payer of record.
