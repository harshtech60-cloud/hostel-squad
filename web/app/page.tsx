"use client";

import { useEffect, useState } from "react";
import {
  DesktopMcpInspectorPanel,
  MobileMcpInspectorDrawer,
} from "@/components/McpInspectorPanel";
import { Step1SquadSetup } from "@/components/Step1SquadSetup";
import { Step2GroupCart, type SharedCartEntry } from "@/components/Step2GroupCart";
import { Step3WingPool } from "@/components/Step3WingPool";
import { Step4CheckoutTracking } from "@/components/Step4CheckoutTracking";
import { SwiggyOpsView } from "@/components/SwiggyOpsView";
import {
  CAMPUS_MENUS,
  CAMPUS_RESTAURANTS,
  DEFAULT_SQUAD_MEMBERS,
  INITIAL_DUES_LEDGER,
  MCP_SIMULATION_LABEL,
  OPEN_WING_POOLS,
  VERIFIED_GATE_ADDRESSES,
  addDuesEntry,
  assignGateRunner,
  calculateImpactReceipt,
  calculateSoloVsSquad,
  check_payment_status,
  computeBlendScore,
  fetch_food_coupons,
  getWeeklyBudgetStatus,
  get_addresses,
  get_food_cart,
  place_food_order,
  search_menu,
  search_restaurants,
  settleDuesEntry,
  track_food_order,
  update_food_cart,
  type BlendScoreResult,
  type CheckPaymentStatusData,
  type DuesEntry,
  type FoodCartData,
  type FoodCoupon,
  type LivingSetup,
  type MemberPreferences,
  type MenuItem,
  type PlaceFoodOrderData,
  type SwiggyMcpLogEntry,
  type SwiggyMenuCategory,
  type SwiggyRestaurant,
  type TrackFoodOrderData,
} from "@/lib/swiggyMcpMock";
import {
  publishSquadEvent,
  saveSquadSessionMeta,
  subscribeSquadEvents,
} from "@/lib/squadSync";

const STEPS = [
  { id: 1, label: "1. Squad", title: "1. Squad", subtitle: "Set preferences & compute Blend Score" },
  { id: 2, label: "2. Menu & Pool", title: "2. Menu & Pool", subtitle: "Add dishes & check Food MCP coupons" },
  { id: 3, label: "3. Split & Pay", title: "3. Split & Pay", subtitle: "Split real ₹40 + ₹18 fees with your wing" },
  { id: 4, label: "4. Track", title: "4. Track", subtitle: "Confirm order, UPI split & Gate Runner" },
] as const;

const HOSTEL_WINGS = ["Hostel H4 - Wing B", "Hostel H2 - Wing A", "Hostel H1 - Wing C"] as const;
const PG_WINGS = ["Sunrise PG - North Lane", "Block C Flats", "PG Cluster - Wing A"] as const;

export default function Home() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [activeView, setActiveView] = useState<"student" | "ops">("student");
  const [midnightMode, setMidnightMode] = useState<boolean>(false);
  const [duesOpen, setDuesOpen] = useState<boolean>(true);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [isLoadingMcp, setIsLoadingMcp] = useState<boolean>(false);

  useEffect(() => {
    if (new Date().getHours() >= 21) {
      setMidnightMode(true);
    }
  }, []);

  // Step 1: Squad & Blend Score
  const [livingSetup, setLivingSetup] = useState<LivingSetup>("hostel");
  const [wing, setWing] = useState<string>(HOSTEL_WINGS[0]);
  const [addressId, setAddressId] = useState<string>(VERIFIED_GATE_ADDRESSES[0].addressId);
  const [members, setMembers] = useState<MemberPreferences[]>([...DEFAULT_SQUAD_MEMBERS]);
  const [squadCode, setSquadCode] = useState<string>("H4-WING-B-402");
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [joinToast, setJoinToast] = useState<string | null>(null);
  const [rankedRestaurants, setRankedRestaurants] = useState<
    Array<{ restaurant: SwiggyRestaurant; blend: BlendScoreResult }>
  >(() =>
    CAMPUS_RESTAURANTS.map((restaurant) => {
      const items = (CAMPUS_MENUS[restaurant.id] ?? []).reduce<MenuItem[]>(
        (acc, c) => [...acc, ...c.items],
        []
      );
      return {
        restaurant,
        blend: computeBlendScore(restaurant, items, DEFAULT_SQUAD_MEMBERS),
      };
    }).sort((a, b) => b.blend.score - a.blend.score)
  );
  const [selectedRestaurant, setSelectedRestaurant] = useState<SwiggyRestaurant>(
    CAMPUS_RESTAURANTS[0]
  );
  const [restaurantChosen, setRestaurantChosen] = useState<boolean>(false);

  // Step 2: Group Cart (React state as single source of truth)
  const [activeMemberId, setActiveMemberId] = useState<string>(DEFAULT_SQUAD_MEMBERS[0].id);
  const [menuQuery, setMenuQuery] = useState<string>("");
  const [menuCategories, setMenuCategories] = useState<SwiggyMenuCategory[]>(
    CAMPUS_MENUS[CAMPUS_RESTAURANTS[0].id] ?? []
  );
  const [sharedCart, setSharedCart] = useState<SharedCartEntry[]>([]);
  const [mcpCart, setMcpCart] = useState<FoodCartData | null>(null);
  const [coupons, setCoupons] = useState<FoodCoupon[]>([]);

  // Step 3: Wing-Pool & Real Fee Splits
  const [selectedPoolId, setSelectedPoolId] = useState<string>(OPEN_WING_POOLS[0].poolId);
  const [poolCountdowns, setPoolCountdowns] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const pool of OPEN_WING_POOLS) {
      initial[pool.poolId] = pool.closesAtSeconds;
    }
    return initial;
  });
  const [joinedPoolIds, setJoinedPoolIds] = useState<Record<string, boolean>>({
    [OPEN_WING_POOLS[0].poolId]: true,
  });
  const [weeklySpent] = useState<number>(520);

  // Step 4: UPI Payment, Confirmation Gate & Live Tracking
  const [splitMode, setSplitMode] = useState<"equal" | "itemized">("itemized");
  const [confirmedByHost, setConfirmedByHost] = useState<boolean>(false);
  const [placedOrder, setPlacedOrder] = useState<PlaceFoodOrderData | null>(null);
  const [paymentData, setPaymentData] = useState<CheckPaymentStatusData | null>(null);
  const [trackingData, setTrackingData] = useState<TrackFoodOrderData | null>(null);
  const [duesLedger, setDuesLedger] = useState<DuesEntry[]>([...INITIAL_DUES_LEDGER]);
  const [gateRotation, setGateRotation] = useState<number>(0);

  // MCP Inspector Logs
  const [mcpLogs, setMcpLogs] = useState<SwiggyMcpLogEntry[]>([]);

  const handleMcpLog = (entry: SwiggyMcpLogEntry) => {
    setMcpLogs((prev) => {
      const idx = prev.findIndex((item) => item.id === entry.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = entry;
        return next;
      }
      return [entry, ...prev];
    });
  };

  useEffect(() => {
    return subscribeSquadEvents((event) => {
      if (event.type === "MEMBER_JOINED") {
        setMembers((prev) => {
          if (prev.some((m) => m.id === event.member.id)) return prev;
          return [...prev, event.member];
        });
        setJoinToast(`${event.member.firstName} (${event.member.wing}) joined via QR!`);
        setTimeout(() => setJoinToast(null), 3500);
      }
    });
  }, []);

  useEffect(() => {
    setRankedRestaurants(
      CAMPUS_RESTAURANTS.map((restaurant) => {
        const items = (CAMPUS_MENUS[restaurant.id] ?? []).reduce<MenuItem[]>(
          (acc, c) => [...acc, ...c.items],
          []
        );
        return {
          restaurant,
          blend: computeBlendScore(restaurant, items, members),
        };
      }).sort((a, b) => b.blend.score - a.blend.score)
    );
  }, [members]);

  useEffect(() => {
    const timer = setInterval(() => {
      setPoolCountdowns((prev) => {
        const next: Record<string, number> = {};
        for (const [id, secs] of Object.entries(prev)) {
          next[id] = secs > 0 ? secs - 1 : 0;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    saveSquadSessionMeta({
      squadCode,
      wing,
      restaurantId: selectedRestaurant.id,
      restaurantName: selectedRestaurant.name,
      closesAtSeconds: poolCountdowns[selectedPoolId] ?? 480,
    });
  }, [squadCode, wing, selectedRestaurant, selectedPoolId, poolCountdowns]);

  const [origin, setOrigin] = useState<string>("http://localhost:3000");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  const inviteUrl = `${origin}/join/${encodeURIComponent(squadCode)}`;

  const selectedAddress =
    VERIFIED_GATE_ADDRESSES.find((a) => a.addressId === addressId) ??
    VERIFIED_GATE_ADDRESSES[0];

  const handleSwitchLivingSetup = async (nextSetup: LivingSetup) => {
    setLivingSetup(nextSetup);
    const nextWing = nextSetup === "hostel" ? HOSTEL_WINGS[0] : PG_WINGS[0];
    setWing(nextWing);
    setSquadCode(
      nextWing
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "-")
        .slice(0, 12) + "-402"
    );
    setIsLoadingMcp(true);
    const { response } = await get_addresses({ livingSetup: nextSetup }, handleMcpLog);
    setIsLoadingMcp(false);
    if (response.structuredContent.addresses.length > 0) {
      setAddressId(response.structuredContent.addresses[0].addressId);
    }
  };

  const handleUpdateMember = (
    memberId: string,
    patch: Partial<Pick<MemberPreferences, "diet" | "budgetCap" | "mood">>
  ) => {
    setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, ...patch } : m)));
  };

  const handleSearchRestaurants = async () => {
    setIsLoadingMcp(true);
    const { response } = await search_restaurants({ addressId, query: "" }, handleMcpLog);
    setIsLoadingMcp(false);
    if (response.success) {
      setRankedRestaurants(
        response.structuredContent.restaurants
          .map((restaurant) => {
            const items = (CAMPUS_MENUS[restaurant.id] ?? []).reduce<MenuItem[]>(
              (acc, c) => [...acc, ...c.items],
              []
            );
            return {
              restaurant,
              blend: computeBlendScore(restaurant, items, members),
            };
          })
          .sort((a, b) => b.blend.score - a.blend.score)
      );
    }
  };

  const handleSelectRestaurant = async (restaurant: SwiggyRestaurant) => {
    setSelectedRestaurant(restaurant);
    setRestaurantChosen(true);
    setSharedCart([]);
    setMcpCart(null);
    setCurrentStep(2);
    setIsLoadingMcp(true);
    const { response } = await search_menu(
      { restaurantId: restaurant.id, addressId, query: menuQuery },
      handleMcpLog
    );
    setIsLoadingMcp(false);
    if (response.success) {
      setMenuCategories(response.structuredContent.categories);
    }
  };

  const handleSearchMenu = async (nextQuery: string) => {
    setMenuQuery(nextQuery);
    setIsLoadingMcp(true);
    const { response } = await search_menu(
      { restaurantId: selectedRestaurant.id, addressId, query: nextQuery },
      handleMcpLog
    );
    setIsLoadingMcp(false);
    if (response.success) {
      setMenuCategories(response.structuredContent.categories);
    }
  };

  const syncCart = async (nextCart: SharedCartEntry[]) => {
    const aggregated = new Map<string, number>();
    for (const entry of nextCart) {
      aggregated.set(
        entry.menu_item_id,
        (aggregated.get(entry.menu_item_id) ?? 0) + entry.quantity
      );
    }
    const cartItems = Array.from(aggregated.entries()).map(([menu_item_id, quantity]) => ({
      menu_item_id,
      quantity,
    }));

    setIsLoadingMcp(true);
    const { response, cart } = await update_food_cart(
      {
        addressId,
        restaurantId: selectedRestaurant.id,
        restaurantName: selectedRestaurant.name,
        cartItems,
        currentCart: mcpCart,
      },
      handleMcpLog
    );
    setMcpCart(cart);
    if (response.success) {
      const couponRes = await fetch_food_coupons(
        {
          cartId: response.structuredContent.cartId,
          restaurantId: selectedRestaurant.id,
          itemTotal: response.structuredContent.billDetails.itemTotal,
        },
        handleMcpLog
      );
      if (couponRes.response.success) {
        setCoupons(couponRes.response.structuredContent.coupons);
      }
      publishSquadEvent({
        type: "CART_UPDATED",
        squadCode,
        restaurantId: selectedRestaurant.id,
        restaurantName: selectedRestaurant.name,
        itemCount: nextCart.reduce((s, i) => s + i.quantity, 0),
        itemTotal: response.structuredContent.billDetails.itemTotal,
        timestamp: new Date().toISOString(),
      });
    }
    setIsLoadingMcp(false);
  };

  const handleAddDish = async (item: MenuItem) => {
    const activeMember = members.find((m) => m.id === activeMemberId) ?? members[0];
    const existingIdx = sharedCart.findIndex(
      (e) => e.menu_item_id === item.menu_item_id && e.memberId === activeMember.id
    );
    const nextCart =
      existingIdx >= 0
        ? sharedCart.map((e, i) => (i === existingIdx ? { ...e, quantity: e.quantity + 1 } : e))
        : [
            ...sharedCart,
            {
              menu_item_id: item.menu_item_id,
              name: item.name,
              price: item.price,
              quantity: 1,
              memberId: activeMember.id,
              memberName: activeMember.firstName,
            },
          ];
    setSharedCart(nextCart);
    await syncCart(nextCart);
  };

  const handleChangeQuantity = async (menuItemId: string, memberId: string, delta: number) => {
    const nextCart = sharedCart
      .map((e) =>
        e.menu_item_id === menuItemId && e.memberId === memberId
          ? { ...e, quantity: e.quantity + delta }
          : e
      )
      .filter((e) => e.quantity > 0);
    setSharedCart(nextCart);
    await syncCart(nextCart);
  };

  const handleRefreshCart = async () => {
    setIsLoadingMcp(true);
    const { cart } = await get_food_cart({ addressId, currentCart: mcpCart }, handleMcpLog);
    setMcpCart(cart);
    setIsLoadingMcp(false);
  };

  const activePool =
    OPEN_WING_POOLS.find((p) => p.poolId === selectedPoolId) ?? OPEN_WING_POOLS[0];
  const isJoinedActivePool = Boolean(joinedPoolIds[activePool.poolId]);
  const poolMemberCount =
    members.length + (isJoinedActivePool ? activePool.joinedMembers.length : 0);

  const itemTotal = sharedCart.reduce((sum, entry) => sum + entry.price * entry.quantity, 0);
  const soloVsSquad = calculateSoloVsSquad(
    itemTotal,
    activePool.deliveryFee,
    activePool.platformFee,
    poolMemberCount
  );

  const totalFees = activePool.deliveryFee + activePool.platformFee;
  const squadTotalOrder = itemTotal + totalFees;
  const memberShares = members.map((member, idx) => {
    const memberItemsTotal = sharedCart
      .filter((e) => e.memberId === member.id)
      .reduce((sum, e) => sum + e.price * e.quantity, 0);
    const feeShare = Math.round((totalFees / Math.max(1, poolMemberCount)) * 100) / 100;
    const equalItemShare = Math.floor(itemTotal / Math.max(1, members.length));
    const equalRemainder = itemTotal - equalItemShare * members.length;
    const amount =
      splitMode === "equal"
        ? Math.round(equalItemShare + (idx < equalRemainder ? 1 : 0) + feeShare)
        : Math.round(memberItemsTotal + feeShare);
    return { member, amount };
  });

  const avgMemberShare =
    memberShares.length > 0
      ? Math.round(memberShares.reduce((s, m) => s + m.amount, 0) / memberShares.length)
      : 0;
  const weeklyBudget = getWeeklyBudgetStatus(weeklySpent, avgMemberShare);
  const gateRunner = assignGateRunner([...members, ...activePool.joinedMembers], gateRotation);
  const impactReceipt = calculateImpactReceipt({
    ordersBatched: poolMemberCount,
    rupeesSaved: soloVsSquad.totalSaved,
    minsSavedPerOrder: selectedAddress.etaSavedMins,
  });

  const currentBlend =
    rankedRestaurants.find((r) => r.restaurant.id === selectedRestaurant.id)?.blend ??
    rankedRestaurants[0].blend;

  const handlePlaceSquadOrder = async () => {
    setIsLoadingMcp(true);
    const orderRes = await place_food_order(
      {
        addressId,
        paymentMethod: "UPI",
        confirmedByHost,
        currentCart: mcpCart,
        totalAmount: squadTotalOrder,
        upiHandle: "hostelsquad@okicici",
        note: `Pool ${activePool.poolId} at ${selectedAddress.label}`,
      },
      handleMcpLog
    );

    if (orderRes.response.success) {
      setPlacedOrder(orderRes.response.structuredContent);
      setMcpCart(null);
      const payRes = await check_payment_status(
        { orderId: orderRes.response.structuredContent.orderId },
        handleMcpLog
      );
      if (payRes.response.success) {
        setPaymentData(payRes.response.structuredContent);
      }
      const trackRes = await track_food_order(
        { orderId: orderRes.response.structuredContent.orderId },
        handleMcpLog
      );
      if (trackRes.response.success) {
        setTrackingData(trackRes.response.structuredContent);
      }
    }
    setIsLoadingMcp(false);
  };

  const handleMarkMemberPaid = async (memberId: string) => {
    if (!placedOrder) return;
    setIsLoadingMcp(true);
    const payRes = await check_payment_status(
      { orderId: placedOrder.orderId, memberId },
      handleMcpLog
    );
    setIsLoadingMcp(false);
    if (payRes.response.success) {
      setPaymentData(payRes.response.structuredContent);
      publishSquadEvent({
        type: "PAYMENT_UPDATED",
        squadCode,
        memberId,
        status: "PAID",
        timestamp: new Date().toISOString(),
      });
    }
  };

  const handleRefreshTracking = async () => {
    if (!placedOrder) return;
    setIsLoadingMcp(true);
    const trackRes = await track_food_order({ orderId: placedOrder.orderId }, handleMcpLog);
    setIsLoadingMcp(false);
    if (trackRes.response.success) {
      setTrackingData(trackRes.response.structuredContent);
    }
  };

  const handleSimulateMissedSettle = () => {
    const overdueFriend = members[members.length - 1] ?? members[0];
    const hostMember = members[0];
    setDuesLedger((prev) =>
      addDuesEntry(prev, {
        fromFirstName: overdueFriend.firstName,
        toFirstName: hostMember.firstName,
        amount: Math.max(35, avgMemberShare),
        reason: "Missed 15-min settle window",
      })
    );
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // Ignore clipboard errors
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const totalCartItems = sharedCart.reduce((sum, entry) => sum + entry.quantity, 0);
  const nextDisabledReason =
    currentStep === 1 && !restaurantChosen
      ? "Select a restaurant above to continue to Step 2."
      : currentStep === 2 && sharedCart.length === 0
        ? "Add at least 1 dish to continue to Wing-Pool."
        : null;
  const canGoNext = currentStep < STEPS.length && nextDisabledReason === null;

  const progressPercent = (currentStep / STEPS.length) * 100;
  const activeStepMeta = STEPS[currentStep - 1];
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Hostel Squad Impact Receipt: ${impactReceipt.ordersBatched} orders -> 1 delivery, ₹${impactReceipt.rupeesSaved} saved, ${impactReceipt.riderMinutesSaved} rider-mins saved at ${selectedAddress.label}!`
  )}`;

  return (
    <div
      className={`min-h-screen overflow-x-hidden transition-colors ${
        midnightMode ? "bg-zinc-950 text-zinc-100" : "bg-slate-50 text-zinc-900"
      }`}
    >
      <div className="w-full max-w-md md:max-w-3xl lg:max-w-[1380px] mx-auto min-h-screen md:px-6 md:py-6 lg:px-8 lg:py-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
        {/* Left / Main Column */}
        <div
          className={`lg:col-span-8 min-w-0 shadow-xl flex flex-col min-h-screen md:min-h-0 md:rounded-2xl md:overflow-hidden ${
            midnightMode
              ? "bg-zinc-900 text-zinc-100 border border-zinc-800"
              : "bg-white text-zinc-900"
          }`}
        >
          <header className="bg-[#C2410C] text-white px-4 sm:px-5 pt-4 sm:pt-5 pb-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-orange-100 truncate">
                  Swiggy Food MCP • {MCP_SIMULATION_LABEL}
                </p>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Hostel Squad</h1>
              </div>

              <button
                type="button"
                onClick={() => setMidnightMode((m) => !m)}
                aria-pressed={midnightMode}
                className={`min-h-[44px] rounded-full px-3 text-xs font-bold cursor-pointer transition-colors shrink-0 whitespace-nowrap ${
                  midnightMode
                    ? "bg-zinc-950 text-amber-300 border border-amber-400/50"
                    : "bg-black/20 text-white hover:bg-black/30"
                }`}
              >
                <span className="sm:hidden">🌙 9 PM+</span>
                <span className="hidden sm:inline">🌙 Midnight Mode (9 PM+)</span>
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="inline-block rounded-full bg-black/20 px-2.5 py-0.5 text-xs font-semibold text-white">
                For Hostel Wings &amp; PG/Flat Clusters
              </span>
              <span className="inline-block rounded-full bg-emerald-950/60 px-2.5 py-0.5 text-xs font-semibold text-emerald-100">
                College-email verified · Room numbers hidden
              </span>
            </div>

            {/* Top-Level View Switcher: Student App | Swiggy Ops View */}
            <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-black/20 p-1.5">
              <button
                type="button"
                onClick={() => setActiveView("student")}
                className={`min-h-[44px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  activeView === "student"
                    ? "bg-white text-[#9A3412] shadow-xs"
                    : "text-white hover:bg-white/10"
                }`}
              >
                Student App
              </button>
              <button
                type="button"
                onClick={() => setActiveView("ops")}
                className={`min-h-[44px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  activeView === "ops"
                    ? "bg-white text-[#9A3412] shadow-xs"
                    : "text-white hover:bg-white/10"
                }`}
              >
                Swiggy Ops View
              </button>
            </div>

            {/* Compact Weekly Budget Guardrail Bar */}
            <div
              className={`mt-3 rounded-xl px-3 py-2 text-xs border ${
                weeklyBudget.warningLevel === "exceeded" || weeklyBudget.warningLevel === "warning"
                  ? "bg-amber-50 border-amber-200 text-amber-950"
                  : "bg-black/20 border-white/20 text-white"
              }`}
            >
              <div className="flex items-center justify-between font-bold gap-2 flex-wrap">
                <span>Weekly Budget Guardrail (₹875/wk from ₹3,500/mo allowance)</span>
                <span className="shrink-0">
                  ₹{weeklyBudget.projectedTotal} / ₹{weeklyBudget.weeklyLimit}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-black/20 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    weeklyBudget.warningLevel === "exceeded" ||
                    weeklyBudget.warningLevel === "warning"
                      ? "bg-amber-600"
                      : "bg-emerald-300"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((weeklyBudget.projectedTotal / weeklyBudget.weeklyLimit) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>

            {activeView === "student" && (
              <div className="mt-3">
                <div className="h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {STEPS.map((step) => {
                    const isActive = step.id === currentStep;
                    const isDone = step.id < currentStep;
                    const isLocked =
                      (step.id >= 2 && !restaurantChosen) ||
                      (step.id >= 3 && sharedCart.length === 0);
                    return (
                      <button
                        key={step.id}
                        type="button"
                        disabled={isLocked}
                        onClick={() => setCurrentStep(step.id)}
                        className={`min-h-[44px] rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          isActive
                            ? "bg-white text-[#9A3412] shadow-xs"
                            : isDone
                              ? "bg-black/20 text-white hover:bg-black/30"
                              : "bg-black/10 text-orange-50 hover:bg-black/20"
                        }`}
                      >
                        <div className="text-xs font-bold leading-tight whitespace-nowrap">
                          {step.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </header>

          {activeView === "ops" ? (
            <SwiggyOpsView />
          ) : (
            <main className="flex-1 px-5 py-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">{activeStepMeta.title}</h2>
                  <p className="text-sm text-zinc-500">{activeStepMeta.subtitle}</p>
                </div>
                {isLoadingMcp && (
                  <span className="rounded-full bg-orange-100 border border-orange-300 px-3 py-1 text-xs font-bold text-[#9A3412] animate-pulse shrink-0">
                    MCP Syncing...
                  </span>
                )}
              </div>

              {joinToast && (
                <div
                  role="status"
                  className="rounded-xl bg-emerald-900 text-white px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between"
                >
                  <span>{joinToast}</span>
                  <span className="text-emerald-200 text-xs font-mono">BroadcastChannel</span>
                </div>
              )}

              {currentStep === 1 && (
                <Step1SquadSetup
                  livingSetup={livingSetup}
                  onSwitchLivingSetup={handleSwitchLivingSetup}
                  addressId={addressId}
                  onSelectAddress={setAddressId}
                  selectedAddress={selectedAddress}
                  inviteUrl={inviteUrl}
                  squadCode={squadCode}
                  copiedLink={copiedLink}
                  onCopyInvite={handleCopyInvite}
                  members={members}
                  onUpdateMember={handleUpdateMember}
                  rankedRestaurants={rankedRestaurants}
                  selectedRestaurantId={selectedRestaurant.id}
                  restaurantChosen={restaurantChosen}
                  onSearchRestaurants={handleSearchRestaurants}
                  onSelectRestaurant={handleSelectRestaurant}
                />
              )}

              {currentStep === 2 && (
                <Step2GroupCart
                  selectedRestaurant={selectedRestaurant}
                  currentBlend={currentBlend}
                  members={members}
                  activeMemberId={activeMemberId}
                  onSelectActiveMember={setActiveMemberId}
                  menuQuery={menuQuery}
                  onSearchMenu={handleSearchMenu}
                  menuCategories={menuCategories}
                  sharedCart={sharedCart}
                  itemTotal={itemTotal}
                  coupons={coupons}
                  onRefreshCart={handleRefreshCart}
                  onAddDish={handleAddDish}
                  onChangeQuantity={handleChangeQuantity}
                />
              )}

              {currentStep === 3 && (
                <Step3WingPool
                  selectedPoolId={selectedPoolId}
                  poolCountdowns={poolCountdowns}
                  joinedPoolIds={joinedPoolIds}
                  onTogglePool={(poolId) => {
                    setSelectedPoolId(poolId);
                    setJoinedPoolIds((prev) => ({ ...prev, [poolId]: !prev[poolId] }));
                  }}
                  poolMemberCount={poolMemberCount}
                  soloVsSquad={soloVsSquad}
                  weeklyBudget={weeklyBudget}
                />
              )}

              {currentStep === 4 && (
                <Step4CheckoutTracking
                  placedOrder={placedOrder}
                  squadTotalOrder={squadTotalOrder}
                  splitMode={splitMode}
                  onChangeSplitMode={setSplitMode}
                  memberShares={memberShares}
                  confirmedByHost={confirmedByHost}
                  onToggleConfirmedByHost={setConfirmedByHost}
                  canPlaceOrder={sharedCart.length > 0 && mcpCart !== null}
                  isLoadingMcp={isLoadingMcp}
                  onPlaceSquadOrder={handlePlaceSquadOrder}
                  paymentData={paymentData}
                  onMarkMemberPaid={handleMarkMemberPaid}
                  gateRunner={gateRunner}
                  onRotateGateRunner={() => setGateRotation((r) => r + 1)}
                  onRefreshTracking={handleRefreshTracking}
                  trackingData={trackingData}
                  impactReceipt={impactReceipt}
                  whatsappShareUrl={whatsappShareUrl}
                  duesLedger={duesLedger}
                  duesOpen={duesOpen}
                  onToggleDuesOpen={() => setDuesOpen((o) => !o)}
                  onSimulateMissedSettle={handleSimulateMissedSettle}
                  onSettleDue={(dueId) =>
                    setDuesLedger((prev) => settleDuesEntry(prev, dueId))
                  }
                />
              )}

              {/* Sticky Bottom Cart Bar on Steps 1-2 */}
              {(currentStep === 1 || currentStep === 2) && sharedCart.length > 0 && (
                <div className="sticky bottom-14 lg:bottom-4 z-10 rounded-xl bg-[#C2410C] text-white px-4 py-2 shadow-lg flex items-center justify-between gap-3">
                  <span className="text-xs font-bold">
                    {totalCartItems} {totalCartItems === 1 ? "item" : "items"} · ₹{itemTotal}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(currentStep === 1 ? 2 : 3)}
                    className="min-h-[44px] rounded-lg bg-white px-3 text-xs font-bold text-[#9A3412] hover:bg-orange-50 cursor-pointer shrink-0"
                  >
                    {currentStep === 1 ? "View Squad Cart →" : "Go to Wing-Pool →"}
                  </button>
                </div>
              )}

              {/* Step Gating Helper + Back / Next Navigation */}
              {nextDisabledReason && (
                <p className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {nextDisabledReason}
                </p>
              )}

              <div className="mt-auto pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
                  disabled={currentStep === 1}
                  className="flex-1 min-h-[44px] rounded-xl border border-zinc-300 bg-white text-sm font-semibold text-zinc-800 disabled:opacity-40 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentStep((s) => Math.min(STEPS.length, s + 1))}
                  disabled={!canGoNext}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#C2410C] text-sm font-semibold text-white hover:bg-[#9A3412] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  Next
                </button>
              </div>
            </main>
          )}

          <MobileMcpInspectorDrawer
            logs={mcpLogs}
            open={inspectorOpen}
            onToggle={() => setInspectorOpen((o) => !o)}
          />
        </div>

        {/* Desktop Right Side Panel (lg+) */}
        <aside className="hidden lg:block lg:col-span-4 min-w-0">
          <div className="lg:sticky lg:top-6 space-y-4">
            <section
              className={`rounded-2xl border p-4 shadow-sm space-y-3 ${
                midnightMode
                  ? "border-zinc-800 bg-zinc-900 text-zinc-100"
                  : "border-orange-200 bg-white text-zinc-900"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${
                    midnightMode ? "text-orange-300" : "text-[#9A3412]"
                  }`}
                >
                  Live Squad Summary
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    midnightMode
                      ? "bg-zinc-800 border-zinc-700 text-orange-300"
                      : "bg-orange-100 border-orange-200 text-[#9A3412]"
                  }`}
                >
                  {livingSetup === "hostel" ? "Hostel Wing" : "PG / Flat"}
                </span>
              </div>
              <div className="text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className={midnightMode ? "text-zinc-400" : "text-zinc-600"}>
                    Drop Zone
                  </span>
                  <span className="font-semibold text-right truncate">
                    {selectedAddress.label}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className={midnightMode ? "text-zinc-400" : "text-zinc-600"}>
                    Restaurant
                  </span>
                  <span className="font-semibold text-right truncate">
                    {selectedRestaurant.name}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className={midnightMode ? "text-zinc-400" : "text-zinc-600"}>
                    Item Total
                  </span>
                  <span className="font-bold">₹{itemTotal}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className={midnightMode ? "text-zinc-400" : "text-zinc-600"}>
                    Real Fee Savings
                  </span>
                  <span
                    className={`font-bold ${
                      midnightMode ? "text-emerald-400" : "text-emerald-700"
                    }`}
                  >
                    ₹{soloVsSquad.totalSaved}
                  </span>
                </div>
              </div>
            </section>

            <DesktopMcpInspectorPanel logs={mcpLogs} onClear={() => setMcpLogs([])} />
          </div>
        </aside>
      </div>
    </div>
  );
}
