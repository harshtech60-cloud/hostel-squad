# Hostel Squad — Swiggy Campus Group Ordering

A responsive Next.js 16 prototype for **campus group food ordering and Wing-Pool fee splitting** built around the **Swiggy Food MCP (`https://mcp.swiggy.com/food`)** schema.

Designed for both **Hostel Wings** and **PG / Flat Clusters**, Hostel Squad lets campus friends assemble a squad, rank campus restaurants with a deterministic **Blend Score** across diet, budget cap, and mood, share a single restaurant cart, pool `₹40` delivery + `₹18` platform fees with nearby wingmates, and split the exact integer-rupee total via UPI.

---

## Architecture

```text
hostel-squad/
├── AGENTS.md                         # Swiggy Builders Club MCP doc rules
├── netlify.toml                      # Netlify Next.js build config (base = "web")
├── README.md
└── web/
    ├── app/
    │   ├── layout.tsx                # Geist fonts & metadata
    │   ├── globals.css               # Tailwind v4 + light/midnight theme tokens
    │   ├── page.tsx                  # Main 4-step coordinator + sticky desktop inspector
    │   └── join/[code]/page.tsx      # Same-browser QR/link join route
    ├── components/
    │   ├── ConfettiBurst.tsx         # Zero-dependency canvas confetti
    │   ├── EvidenceChip.tsx          # Pilot survey (n=21) evidence pill
    │   ├── McpInspectorPanel.tsx     # Desktop side panel & mobile bottom drawer
    │   ├── SquadQrCode.tsx           # Scannable QR code canvas component
    │   ├── Step1SquadSetup.tsx       # Living setup, drop zones, QR & Blend Score
    │   ├── Step2GroupCart.tsx        # Menu search, friend switcher, cart & coupons
    │   ├── Step3WingPool.tsx         # Restaurant-tied Wing-Pools & Solo vs Squad
    │   ├── Step4CheckoutTracking.tsx # Exact UPI split, host confirm & timeout check
    │   ├── Step4LiveTracker.tsx      # Auto-tracker, Gate Runner, Impact & Dues
    │   ├── SwiggyOpsView.tsx         # Static supply-side gate batching dashboard
    │   └── useCountUp.ts             # 600ms eased number count-up hook
    └── lib/
        ├── splitMath.ts              # Pure largest-remainder split + dev invariant
        ├── surveyEvidence.ts         # Pilot survey (n=21) constants
        ├── squadSync.ts              # BroadcastChannel + localStorage tab sync
        └── swiggyMcpMock.ts          # 11 simulated Food MCP tools & domain helpers
```

---

## Features-to-Survey-Evidence Table

All campus stats come from our pilot survey (`n = 21`, single campus):

| Feature | Survey Evidence (`n = 21`) | Where Shown |
| --- | --- | --- |
| **Squad Setup & PG/Hostel Toggle** | `15/21` order in a group at least half the time (`groupOften`); `10/21` live in PG or flat, `6` hostel, `5` day scholars (`pgFlat`) | Step 1 (`EvidenceChip`) |
| **Restaurant-Tied Wing-Pool** | `16/21` cancelled an order under `₹120` because of fees (`cancelledSmallOrders`); `16/21` rated pooled `₹0` delivery 4–5 out of 5 (`wantPooledFees`) | Step 3 (`EvidenceChip`) |
| **Exact UPI Auto-Split** | `17/21` faced delays, awkwardness, or forgotten payments splitting bills (`paymentFriction`); `10/21` one person pays & chases on UPI (`hostChases`); `8/21` wait for everyone to pay before ordering (`waitFirst`); `19/21` rated auto-split 4–5 out of 5 (`wantAutoSplit`) | Step 4 (`EvidenceChip`) |
| **Gate Runner, Weekly Budget Guardrail, Midnight Mode** | Marked as **Extra** (no survey evidence attached) | Header, Step 3, Step 4 |

---

## What Is Simulated

This is a **frontend-only prototype** with no backend server:
- **Swiggy Food MCP Layer (`web/lib/swiggyMcpMock.ts`):** Labeled *"Simulated, mirrors official schema"*. All 11 Food MCP tools (`search_restaurants`, `search_menu`, `get_addresses`, `get_food_cart`, `update_food_cart`, `fetch_food_coupons`, `apply_food_coupon`, `place_food_order`, `check_payment_status`, `track_food_order`, `get_food_orders`) run in-memory with 400–800 ms simulated latency. There is **no real Swiggy API integration** or live UPI payment gateway.
- **Deterministic Blend Score (`computeBlendScore`):** Pure rule-based scoring out of 100 over diet compatibility, menu price vs. budget cap, and mood tag overlap. There is **no AI/LLM inference**.
- **Same-Browser Tab Sync (`web/lib/squadSync.ts`):** Uses `BroadcastChannel('hostel-squad-sync')` with a `localStorage` fallback. Live sync works **between tabs of the same browser only** — not across separate phones or devices.
- **College Email Check (`/join/[code]`):** Client-side regex check for `.ac.in`, `.edu`, or `.edu.in` suffixes (production would use Swiggy Student Rewards login).
- **Swiggy Ops View (`web/components/SwiggyOpsView.tsx`):** Static illustrative supply-side gate-batching metrics.

---

## How to Record the Demo from Localhost

1. **Start the dev server:**
   ```bash
   cd web
   npm install
   npm run dev
   ```
2. **Open with `?demo=1`:**
   Visit `http://localhost:3000/?demo=1` (on desktop `>= 1024px` so the **Swiggy MCP Inspector** side panel is visible on the right).
3. **Optional — Show same-browser QR/tab join:**
   - On **Step 1**, copy or click **Open `/join/...` in new tab** in the same browser.
   - Submit a friend's name, wing, `.ac.in`/`.edu` email, diet, budget cap, and mood; show the friend appearing live in the host tab.
4. **Preload & walk through Steps 3 → 4:**
   - Click **Load demo data** in the top header (visible only with `?demo=1`). It adds 4 items across the 3 squad members on the top-Blend restaurant, joins the matching Wing-Pool, syncs `update_food_cart`, and jumps to **Step 3**.
   - Toggle **Equal Split** vs **Itemized Split** on **Step 4**, confirm the order total, click **Place Squad Order via Food MCP**, mark members **Paid**, and watch the live tracker + **Gate Runner** + **Impact Receipt**.
   - Toggle **🌙 Midnight Mode** in the header to show the dark theme.

---

## Verification

```bash
cd web
npx tsc --noEmit
npm run lint
npx next build --webpack
```
