# Hostel Squad — Swiggy Campus Group Ordering

A mobile-first, responsive Next.js prototype for **campus group food ordering and Wing-Pool fee splitting** built around the **Swiggy Food MCP (`https://mcp.swiggy.com/food`)** schema.

Designed for both **Hostel Wings** and **PG / Flat Clusters**, Hostel Squad lets campus friends assemble a squad, compute a deterministic **Blend Score** across everyone's diet, budget cap, and mood, share a single restaurant cart, split real delivery (`₹40`) and platform (`₹18`) fees with nearby wingmates, and coordinate gate pickup with a rotating **Gate Runner** and 4-digit **Handover PIN**.

---

## Key Features

- **4-Step Guided Flow (`1. Squad` → `2. Menu & Pool` → `3. Split & Pay` → `4. Track`):**
  - **Step 1 — Squad & Deterministic Blend Score:** Switch between **Hostel Wing** and **PG / Flat** setups, select verified gate drop zones (first name + wing only; room numbers are never stored), edit per-member Diet (`Veg` / `Non-Veg` / `Any`), Budget Cap, and Mood (`Spicy` / `Comfort` / `Quick` / `Healthy`), and rank campus restaurants with `computeBlendScore`.
  - **Real QR Join & Cross-Window Sync (`/join/[code]`):** Renders a scannable `<SquadQrCode />` using `qrcode` and syncs `MEMBER_JOINED`, `CART_UPDATED`, and `PAYMENT_UPDATED` events in real time across browser windows via `BroadcastChannel('hostel-squad-sync')` with a `localStorage` fallback.
  - **Step 2 — Group Cart:** Friend-switcher pills, live menu search (`search_menu`), `Blend Match` dish highlights, pure cart state (`update_food_cart` / `get_food_cart`), and Food MCP coupon eligibility checks (`fetch_food_coupons`).
  - **Step 3 — Open Wing-Pools & Real Fee Splits:** Live countdowns for single-restaurant Wing-Pools, **Solo vs. Squad** fee comparison (`(₹40 + ₹18) / pooledMembers`) with 600ms animated savings count-up, and a **Weekly Student Budget Guardrail** (`₹875/wk` from a `₹3,500/mo` allowance).
  - **Step 4 — UPI Split, Confirmation Gate & Live Tracker:** Equal vs. Itemized split, explicit `confirmedByHost: true` gate, `place_food_order` with `upi://pay?...` intent URLs, `check_payment_status`, order-placed confetti burst, auto-advancing 4-stage live tracker (`Confirmed → Kitchen Preparing → Out to Gate Drop Zone → Handed to Gate Runner`), rotating **Gate Runner + Handover PIN**, **Impact Receipt** with WhatsApp share, and a collapsible **Squad Dues Ledger**.
- **Swiggy MCP Inspector (`Simulated, mirrors official schema`):**
  - Implements 9 async Food MCP tools (`search_restaurants`, `search_menu`, `get_addresses`, `get_food_cart`, `update_food_cart`, `fetch_food_coupons`, `place_food_order`, `check_payment_status`, `track_food_order`) with 400–800 ms simulated latency, `PENDING` → `200 OK` status pills, latency badges, and full JSON request/response payloads.
  - Sticky right-hand side panel on desktop (`lg+`) and collapsible bottom drawer on mobile (`< lg`).
- **Midnight Mode & Swiggy Ops View:**
  - Auto-enables dark theme at `21:00`+ with a manual **🌙 Midnight Mode (9 PM+)** toggle in the header.
  - Top-level **Student App | Swiggy Ops View** switcher showing supply-side **Batched Drops per Campus Gate** metrics.
- **Accessibility:** WCAG AA contrast (`#C2410C` for white-text actions), `12px` (`text-xs`) minimum font size, `44px` minimum tap targets, and `Geist` typography.

---

## Project Structure

```text
hostel-squad/
├── AGENTS.md                        # Swiggy Builders Club MCP doc rules
├── web/
│   ├── app/
│   │   ├── layout.tsx               # Geist fonts & metadata
│   │   ├── globals.css              # Tailwind v4 + font configuration
│   │   ├── page.tsx                 # Main 4-step Hostel Squad coordinator
│   │   └── join/[code]/page.tsx     # Multi-window / mobile QR join route
│   ├── components/
│   │   ├── ConfettiBurst.tsx        # Zero-dependency canvas confetti
│   │   ├── McpInspectorPanel.tsx    # Desktop side-panel & mobile drawer
│   │   ├── SquadQrCode.tsx          # Scannable QR code canvas component
│   │   ├── Step1SquadSetup.tsx      # Squad, drop-zones & Blend Score
│   │   ├── Step2GroupCart.tsx       # Menu search, friend switcher & cart
│   │   ├── Step3WingPool.tsx        # Wing-pools, fee splits & budget bar
│   │   ├── Step4CheckoutTracking.tsx# UPI checkout & confirmation gate
│   │   ├── Step4LiveTracker.tsx     # Auto-tracker, Gate Runner & Impact
│   │   ├── SwiggyOpsView.tsx        # Supply-side gate batching dashboard
│   │   └── useCountUp.ts            # 600ms eased number count-up hook
│   └── lib/
│       ├── swiggyMcpMock.ts         # 9 Food MCP tools & domain helpers
│       └── squadSync.ts             # BroadcastChannel + localStorage sync
└── README.md
```

---

## Getting Started

```bash
cd web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. To test cross-window sync, click **Open /join/... in new tab** on Step 1 (or visit `/join/H4-WING-B-402`) and submit a friend's preferences.

### Verification

```bash
cd web
npx tsc --noEmit
npm run lint
npm run build
```
