"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
  PICKUP_WINDOWS,
  POLL_MS,
  RIDER_MIN_PER_DELIVERY,
  VERIFIED_GATE_ADDRESSES,
  addDuesEntry,
  advanceMockOrderStage,
  apply_food_coupon,
  assignGateRunner,
  calculateImpactReceipt,
  calculateSoloVsSquad,
  check_payment_status,
  computeBlendScore,
  fetch_food_coupons,
  findCompatiblePools,
  getCampusLocalTimeParts,
  getPoolLifecycleState,
  getNextAvailablePickupWindow,
  getWeeklyBudgetStatus,
  get_addresses,
  get_food_cart,
  get_food_orders,
  isSlotWithinPickupHours,
  place_food_order,
  resetMockOrderStage,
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
  type OrderPaymentStatus,
  type PickupWindow,
  type PlaceFoodOrderData,
  type SwiggyMcpLogEntry,
  type SwiggyMenuCategory,
  type SwiggyRestaurant,
  type TrackFoodOrderData,
  type WingPool,
} from "@/lib/swiggyMcpMock";
import {
  publishSquadEvent,
  saveSquadSessionMeta,
  subscribeSquadEvents,
} from "@/lib/squadSync";
import { computeSplit } from "@/lib/splitMath";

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
    const hour = new Date().getHours();
    if (hour >= 21 || hour < 5) {
      const id = setTimeout(() => setMidnightMode(true), 0);
      return () => clearTimeout(id);
    }
  }, []);

  // Step 1: Squad & Blend Score
  const [livingSetup, setLivingSetup] = useState<LivingSetup>("hostel");
  const [wing, setWing] = useState<string>(HOSTEL_WINGS[0]);
  const [addressId, setAddressId] = useState<string>(VERIFIED_GATE_ADDRESSES[0].addressId);
  const [pickupHoursByCampus, setPickupHoursByCampus] = useState<Record<string, string>>({
    "North Campus Hostels": "07:00 AM – 02:00 AM",
    "South Campus PG Cluster": "08:00 AM – 11:30 PM",
  });
  const [pickupWindow, setPickupWindow] = useState<PickupWindow>("now");
  const [members, setMembers] = useState<MemberPreferences[]>([...DEFAULT_SQUAD_MEMBERS]);
  const [squadCode, setSquadCode] = useState<string>("H4-WING-B-402");
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [joinToast, setJoinToast] = useState<string | null>(null);
  const [searchRankedOverride, setSearchRankedOverride] = useState<
    Array<{ restaurant: SwiggyRestaurant; blend: BlendScoreResult }> | null
  >(null);
  const rankedRestaurants = useMemo(
    () =>
      searchRankedOverride ??
      CAMPUS_RESTAURANTS.map((restaurant) => {
        const items = (CAMPUS_MENUS[restaurant.id] ?? []).reduce<MenuItem[]>(
          (acc, c) => [...acc, ...c.items],
          []
        );
        return {
          restaurant,
          blend: computeBlendScore(restaurant, items, members),
        };
      }).sort((a, b) => b.blend.score - a.blend.score),
    [members, searchRankedOverride]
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
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [appliedCouponDiscount, setAppliedCouponDiscount] = useState<number>(0);

  // Step 3: Wing-Pool & Real Fee Splits
  const [selectedPoolId, setSelectedPoolId] = useState<string>(OPEN_WING_POOLS[0].poolId);
  const [poolCountdowns, setPoolCountdowns] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const pool of OPEN_WING_POOLS) {
      initial[pool.poolId] = pool.closesAtSeconds;
    }
    return initial;
  });
  const [joinedPoolIds, setJoinedPoolIds] = useState<Record<string, boolean>>({});
  const [customPoolStarted, setCustomPoolStarted] = useState<boolean>(false);
  const [isPoolCancelled, setIsPoolCancelled] = useState<boolean>(false);
  const [weeklySpent] = useState<number>(520);

  // Step 4: UPI Payment, Confirmation Gate & Live Tracking
  const [splitMode, setSplitMode] = useState<"equal" | "itemized">("itemized");
  const [confirmedByHost, setConfirmedByHost] = useState<boolean>(false);
  const [frozenReviewTotal, setFrozenReviewTotal] = useState<number | null>(null);
  const [totalsChangedNeedsReview, setTotalsChangedNeedsReview] = useState<boolean>(false);
  const isPlacingOrderRef = useRef<boolean>(false);
  const [restaurantUnavailable, setRestaurantUnavailable] = useState<boolean>(false);
  const [hostUpiHandle, setHostUpiHandle] = useState<string>("aarav.h4@okicici");
  const [timeoutOrderExists, setTimeoutOrderExists] = useState<boolean>(true);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlaceFoodOrderData | null>(null);
  const [paymentData, setPaymentData] = useState<CheckPaymentStatusData | null>(null);
  const [trackingData, setTrackingData] = useState<TrackFoodOrderData | null>(null);
  const lastTrackAtRef = useRef<number>(0);
  const [trackCooldownSecs, setTrackCooldownSecs] = useState<number>(0);
  const [duesLedger, setDuesLedger] = useState<DuesEntry[]>([...INITIAL_DUES_LEDGER]);
  const [gateRotation, setGateRotation] = useState<number>(0);
  const [gateRunnerMode, setGateRunnerMode] = useState<"volunteer" | "self_collect">("self_collect");
  const [gateDelayMins, setGateDelayMins] = useState<number>(0);
  const [currentMinutes, setCurrentMinutes] = useState<number | undefined>(undefined);
  const [campusDateIso, setCampusDateIso] = useState<string | undefined>(undefined);

  const selectedAddress =
    VERIFIED_GATE_ADDRESSES.find((a) => a.addressId === addressId) ?? VERIFIED_GATE_ADDRESSES[0];

  useEffect(() => {
    const syncClock = () => {
      const campusNow = getCampusLocalTimeParts(selectedAddress.timezone);
      setCurrentMinutes(campusNow.minutes);
      setCampusDateIso(campusNow.dateIso);
    };
    syncClock();
    const timer = setInterval(syncClock, 60000);
    return () => clearInterval(timer);
  }, [selectedAddress.timezone]);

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

  const isUrlDemo = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("demo") === "1",
    () => false
  );
  const [demoModeOverride, setDemoModeOverride] = useState<boolean | null>(null);
  const isDemoMode = demoModeOverride ?? isUrlDemo;

  const handleLoadDemo = async () => {
    const topRestaurant = rankedRestaurants[0]?.restaurant ?? CAMPUS_RESTAURANTS[0];
    const topMenu = CAMPUS_MENUS[topRestaurant.id] ?? [];
    const flatMenuItems = topMenu.flatMap((cat) => cat.items);
    const pickItem = (idx: number) => flatMenuItems[idx % Math.max(1, flatMenuItems.length)];

    const demoCart: SharedCartEntry[] =
      flatMenuItems.length > 0
        ? [
            {
              memberId: members[0].id,
              memberName: members[0].firstName,
              menu_item_id: pickItem(0).menu_item_id,
              name: pickItem(0).name,
              price: pickItem(0).price,
              quantity: 1,
            },
            {
              memberId: members[1 % members.length].id,
              memberName: members[1 % members.length].firstName,
              menu_item_id: pickItem(1).menu_item_id,
              name: pickItem(1).name,
              price: pickItem(1).price,
              quantity: 1,
            },
            {
              memberId: members[2 % members.length].id,
              memberName: members[2 % members.length].firstName,
              menu_item_id: pickItem(2).menu_item_id,
              name: pickItem(2).name,
              price: pickItem(2).price,
              quantity: 1,
            },
            {
              memberId: members[0].id,
              memberName: members[0].firstName,
              menu_item_id: pickItem(3).menu_item_id,
              name: pickItem(3).name,
              price: pickItem(3).price,
              quantity: 1,
            },
          ]
        : [];

    const matchingPool = OPEN_WING_POOLS.find((p) => p.restaurantId === topRestaurant.id);
    const pooledDemoEntries: SharedCartEntry[] = matchingPool
      ? matchingPool.joinedMembers.flatMap((jm) =>
          jm.items.map((it) => ({
            memberId: jm.id,
            memberName: jm.firstName,
            menu_item_id: it.menu_item_id,
            name: it.name,
            price: it.price,
            quantity: it.quantity,
          }))
        )
      : [];
    const fullDemoCart = [...demoCart, ...pooledDemoEntries];
    setActiveView("student");
    setLivingSetup("hostel");
    setWing(HOSTEL_WINGS[0]);
    setAddressId(VERIFIED_GATE_ADDRESSES[0].addressId);
    setPickupWindow("now");
    setSelectedRestaurant(topRestaurant);
    setRestaurantChosen(true);
    setMenuCategories(topMenu);
    if (matchingPool) {
      setSelectedPoolId(matchingPool.poolId);
      setJoinedPoolIds({ [matchingPool.poolId]: true });
    } else {
      setJoinedPoolIds({});
    }
    setCustomPoolStarted(false);
    setAppliedCouponCode(null);
    setAppliedCouponDiscount(0);
    setSharedCart(fullDemoCart);
    setPlacedOrder(null);
    setPaymentData(null);
    setTrackingData(null);
    setCurrentStep(3);
    setIsLoadingMcp(true);
    const { cart } = await update_food_cart(
      {
        addressId,
        restaurantId: topRestaurant.id,
        restaurantName: topRestaurant.name,
        cartItems: fullDemoCart.map((c) => ({ menu_item_id: c.menu_item_id, quantity: c.quantity })),
        currentCart: null,
      },
      handleMcpLog
    );
    setIsLoadingMcp(false);
    setMcpCart(cart);
  };

  const [mountEpochMs, setMountEpochMs] = useState<number>(0);
  useEffect(() => {
    const id = setTimeout(() => setMountEpochMs(Date.now()), 0);
    return () => clearTimeout(id);
  }, []);

  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "http://localhost:3000"
  );
  const currentPoolForInvite =
    OPEN_WING_POOLS.find((p) => p.restaurantId === selectedRestaurant.id) ?? OPEN_WING_POOLS[0];
  const closesAtEpochMs =
    (mountEpochMs > 0 ? mountEpochMs : 1700000000000) +
    currentPoolForInvite.closesAtSeconds * 1000;
  const inviteQuery = new URLSearchParams({
    restaurantId: selectedRestaurant.id,
    restaurantName: selectedRestaurant.name,
    wing,
    closesAt: String(closesAtEpochMs),
  }).toString();
  const inviteUrl = `${origin}/join/${encodeURIComponent(squadCode)}?${inviteQuery}`;

  const currentCampusPickupHours =
    pickupHoursByCampus[selectedAddress.campusName] ?? selectedAddress.pickupHours;

  const handleSwitchLivingSetup = async (nextSetup: LivingSetup) => {
    setLivingSetup(nextSetup);
    const nextWing = nextSetup === "hostel" ? HOSTEL_WINGS[0] : PG_WINGS[0];
    setWing(nextWing);
    setJoinedPoolIds({});
    setCustomPoolStarted(false);
    const allPooledIds = new Set(OPEN_WING_POOLS.flatMap((p) => p.joinedMembers.map((jm) => jm.id)));
    const cleanedCart = sharedCart.filter((entry) => !allPooledIds.has(entry.memberId));
    if (cleanedCart.length !== sharedCart.length) {
      setSharedCart(cleanedCart);
      await syncCart(cleanedCart);
    }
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
      setSearchRankedOverride(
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
    if (!isSelectedSlotAvailable) return;
    setSelectedRestaurant(restaurant);
    setRestaurantChosen(true);
    const matchingPool = findCompatiblePools(OPEN_WING_POOLS, {
      wing,
      addressId,
      pickupWindow,
      restaurantId: restaurant.id,
      campusPickupHours: currentCampusPickupHours,
      nowMinutes: currentMinutes,
    })[0];
    setSelectedPoolId(matchingPool ? matchingPool.poolId : "");
    setJoinedPoolIds({});
    setCustomPoolStarted(false);
    setAppliedCouponCode(null);
    setAppliedCouponDiscount(0);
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

  const handleJoinPoolFromHome = async (pool: WingPool) => {
    if (!isSelectedSlotAvailable) return;
    const restaurant =
      CAMPUS_RESTAURANTS.find((r) => r.id === pool.restaurantId) ?? CAMPUS_RESTAURANTS[0];
    const allPooledIds = new Set(OPEN_WING_POOLS.flatMap((p) => p.joinedMembers.map((jm) => jm.id)));
    const userItems =
      selectedRestaurant.id === restaurant.id
        ? sharedCart.filter((entry) => !allPooledIds.has(entry.memberId))
        : [];
    const pooledEntries: SharedCartEntry[] = pool.joinedMembers.flatMap((jm) =>
      jm.items.map((it) => ({
        memberId: jm.id,
        memberName: jm.firstName,
        menu_item_id: it.menu_item_id,
        name: it.name,
        price: it.price,
        quantity: it.quantity,
      }))
    );
    const nextCart = [...userItems, ...pooledEntries];

    setSelectedRestaurant(restaurant);
    setRestaurantChosen(true);
    setSelectedPoolId(pool.poolId);
    setJoinedPoolIds({ [pool.poolId]: true });
    setCustomPoolStarted(false);
    setAppliedCouponCode(null);
    setAppliedCouponDiscount(0);
    setSharedCart(nextCart);
    setCurrentStep(2);
    setIsLoadingMcp(true);
    const [menuRes] = await Promise.all([
      search_menu({ restaurantId: restaurant.id, addressId, query: menuQuery }, handleMcpLog),
      syncCart(nextCart),
    ]);
    setIsLoadingMcp(false);
    if (menuRes.response.success) {
      setMenuCategories(menuRes.response.structuredContent.categories);
    }
  };

  const handleStartPoolFromHome = async (restaurant: SwiggyRestaurant) => {
    await handleSelectRestaurant(restaurant);
    setCustomPoolStarted(true);
  };

  const handleOrderIndependentlyFromHome = async (restaurant: SwiggyRestaurant) => {
    await handleSelectRestaurant(restaurant);
    setCustomPoolStarted(false);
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
    if (frozenReviewTotal !== null || confirmedByHost) {
      setFrozenReviewTotal(null);
      setConfirmedByHost(false);
      setTotalsChangedNeedsReview(true);
    }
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
    if (frozenReviewTotal !== null || confirmedByHost) {
      setFrozenReviewTotal(null);
      setConfirmedByHost(false);
      setTotalsChangedNeedsReview(true);
    }
    await syncCart(nextCart);
  };

  const handleApplyCoupon = async (couponCode: string) => {
    setIsLoadingMcp(true);
    const { response, cart } = await apply_food_coupon(
      {
        couponCode,
        cartId: mcpCart?.cartId,
        addressId,
        currentCart: mcpCart,
      },
      handleMcpLog
    );
    setIsLoadingMcp(false);
    if (response.success && response.structuredContent.applied) {
      setMcpCart(cart);
      setAppliedCouponCode(response.structuredContent.couponCode);
      setAppliedCouponDiscount(response.structuredContent.discountAmount);
      setFrozenReviewTotal(null);
      setTotalsChangedNeedsReview(true);
      setConfirmedByHost(false);
    }
  };

  const handleRemovePayer = async (memberId: string) => {
    if (members[0]?.id === memberId) return;
    const nextMembers = members.filter((m) => m.id !== memberId);
    const nextCart = sharedCart.filter((e) => e.memberId !== memberId);
    if (nextMembers.length !== members.length) {
      setMembers(nextMembers);
    }
    setSharedCart(nextCart);
    setFrozenReviewTotal(null);
    setTotalsChangedNeedsReview(true);
    setConfirmedByHost(false);
    await syncCart(nextCart);
  };

  const handleCancelOrRecoverOrder = () => {
    setPlacedOrder(null);
    setPaymentData(null);
    setTrackingData(null);
    setOrderNotice(null);
    setConfirmedByHost(false);
  };

  const handleCancelPool = () => {
    setIsPoolCancelled(true);
    setConfirmedByHost(false);
    setFrozenReviewTotal(null);
  };

  const handleStartAnotherPool = () => {
    handleCancelOrRecoverOrder();
    setIsPoolCancelled(false);
    setJoinedPoolIds({});
    setCustomPoolStarted(true);
    setRestaurantUnavailable(false);
    setCurrentStep(1);
  };

  const handleOrderIndependentlyRecover = () => {
    handleCancelOrRecoverOrder();
    setIsPoolCancelled(false);
    const allPooledIds = new Set(OPEN_WING_POOLS.flatMap((p) => p.joinedMembers.map((jm) => jm.id)));
    const squadOnlyCart = sharedCart.filter((e) => !allPooledIds.has(e.memberId));
    setJoinedPoolIds({});
    setCustomPoolStarted(false);
    setRestaurantUnavailable(false);
    setSharedCart(squadOnlyCart);
    void syncCart(squadOnlyCart);
    setCurrentStep(2);
  };

  const handleRefreshCart = async () => {
    setIsLoadingMcp(true);
    const { cart } = await get_food_cart({ addressId, currentCart: mcpCart }, handleMcpLog);
    setMcpCart(cart);
    setIsLoadingMcp(false);
  };

  const handleTogglePool = async (poolId: string) => {
    const pool = OPEN_WING_POOLS.find((p) => p.poolId === poolId);
    if (
      !pool ||
      pool.restaurantId !== selectedRestaurant.id ||
      pool.wing !== wing ||
      pool.addressId !== addressId ||
      pool.pickupWindow !== pickupWindow
    ) {
      return;
    }

    const wasJoined = Boolean(joinedPoolIds[poolId]);
    const pooledIds = new Set(pool.joinedMembers.map((jm) => jm.id));
    const baseCart = sharedCart.filter((entry) => !pooledIds.has(entry.memberId));

    const nextCart: SharedCartEntry[] = wasJoined
      ? baseCart
      : [
          ...baseCart,
          ...pool.joinedMembers.flatMap((jm) =>
            jm.items.map((it) => ({
              memberId: jm.id,
              memberName: jm.firstName,
              menu_item_id: it.menu_item_id,
              name: it.name,
              price: it.price,
              quantity: it.quantity,
            }))
          ),
        ];

    setSelectedPoolId(poolId);
    setJoinedPoolIds((prev) => ({ ...prev, [poolId]: !wasJoined }));
    setSharedCart(nextCart);
    if (frozenReviewTotal !== null || confirmedByHost) {
      setFrozenReviewTotal(null);
      setConfirmedByHost(false);
      setTotalsChangedNeedsReview(true);
    }
    await syncCart(nextCart);
  };

  const compatibleHomePools = findCompatiblePools(OPEN_WING_POOLS, {
    wing,
    addressId,
    pickupWindow,
    campusPickupHours: currentCampusPickupHours,
    nowMinutes: currentMinutes,
  });

  const activePool =
    findCompatiblePools(OPEN_WING_POOLS, {
      wing,
      addressId,
      pickupWindow,
      restaurantId: selectedRestaurant.id,
      campusPickupHours: currentCampusPickupHours,
      nowMinutes: currentMinutes,
    })[0] ?? null;

  const requestedPickupLabel =
    PICKUP_WINDOWS.find((w) => w.id === pickupWindow)?.rangeLabel ?? "Next 20–30 mins";
  const baseEtaText = trackingData
    ? `~${trackingData.etaMinutes + gateDelayMins} mins`
    : gateDelayMins > 0
      ? `${selectedRestaurant.sla.slaString} (+${gateDelayMins}m delay)`
      : selectedRestaurant.sla.slaString;
  const activePoolSecondsLeft = activePool
    ? Math.max(0, poolCountdowns[activePool.poolId] ?? activePool.closesAtSeconds)
    : 0;
  const isPoolClosed = activePool !== null && activePoolSecondsLeft <= 0;
  const poolLifecycleState = getPoolLifecycleState({
    isCancelled: isPoolCancelled,
    isPoolClosed,
    secondsLeft: activePoolSecondsLeft,
    hasPlacedOrder: placedOrder !== null,
    isAllPaid: paymentData?.overallStatus === "PAID",
    isAwaitingConfirmation: currentStep === 4 && placedOrder === null,
  });

  const handleRestartPool = (poolId: string) => {
    setPoolCountdowns((prev) => ({ ...prev, [poolId]: 900 }));
  };
  const isJoinedActivePool = activePool ? Boolean(joinedPoolIds[activePool.poolId]) : false;
  const allPayers =
    isJoinedActivePool && activePool ? [...members, ...activePool.joinedMembers] : members;
  const deliveryFee = activePool?.deliveryFee ?? 40;
  const platformFee = activePool?.platformFee ?? 18;

  const itemTotal = sharedCart.reduce(
    (sum, entry) => sum + entry.price * entry.quantity,
    0
  );

  const squadSplit = computeSplit({
    items: sharedCart,
    payers: allPayers,
    deliveryFee,
    platformFee,
    couponDiscount: appliedCouponDiscount,
    mode: splitMode,
  });
  const realPayerCount =
    squadSplit.shares.length > 0 ? squadSplit.shares.length : Math.max(1, members.length);
  const soloVsSquad = calculateSoloVsSquad(
    itemTotal,
    deliveryFee,
    platformFee,
    realPayerCount
  );
  const squadTotalOrder = squadSplit.orderTotal;
  const memberShares = squadSplit.shares.map((share) => ({
    member: share.payer,
    itemsTotal: share.itemsTotal,
    deliveryFeeShare: share.deliveryFeeShare,
    platformFeeShare: share.platformFeeShare,
    discountShare: share.discountShare,
    amount: share.amount,
  }));

  const avgMemberShare =
    memberShares.length > 0
      ? Math.round(memberShares.reduce((s, m) => s + m.amount, 0) / memberShares.length)
      : 0;
  const weeklyBudget = getWeeklyBudgetStatus(weeklySpent, avgMemberShare);
  const gateRunner = assignGateRunner(allPayers, gateRotation);
  const impactReceipt = calculateImpactReceipt({
    ordersBatched: squadSplit.shares.length,
    rupeesSaved: soloVsSquad.totalSaved,
    minsSavedPerOrder: RIDER_MIN_PER_DELIVERY,
  });

  const currentBlend =
    rankedRestaurants.find((r) => r.restaurant.id === selectedRestaurant.id)?.blend ??
    rankedRestaurants[0].blend;

  const handlePlaceSquadOrder = async (simulateTimeout = false) => {
    if (!isSelectedSlotAvailable) {
      setOrderNotice(
        nextAvailableSlot
          ? `Selected pickup slot is outside campus hours (${currentCampusPickupHours}). Switch to ${nextAvailableSlot.displayLabel} before placing the order.`
          : `Campus gate is closed for all pickup slots (${currentCampusPickupHours}).`
      );
      return;
    }
    if (isPlacingOrderRef.current || placedOrder !== null) return;
    isPlacingOrderRef.current = true;
    setOrderNotice(null);
    setIsLoadingMcp(true);
    try {
      const orderRes = await place_food_order(
        {
          addressId,
          paymentMethod: "UPI",
          confirmedByHost,
          currentCart: mcpCart,
          totalAmount: frozenReviewTotal ?? squadTotalOrder,
          memberShares: squadSplit.shares.map((s) => ({
            memberId: s.payer.id,
            firstName: s.payer.firstName,
            wing: s.payer.wing,
            amount: s.amount,
          })),
          upiHandle: hostUpiHandle,
          note: `Pool ${activePool?.poolId ?? "squad-only"} at ${selectedAddress.label}`,
          ...(simulateTimeout ? { simulateTimeout: true, timeoutOrderExists } : {}),
        },
        handleMcpLog
      );

      if (!orderRes.response.success && orderRes.response.error?.code === "GATEWAY_TIMEOUT") {
        const ordersRes = await get_food_orders(
          { addressId, activeOnly: true },
          handleMcpLog
        );
        const found = ordersRes.response.structuredContent.orders.find(
          (o) => o.status === "PENDING_PAYMENT" || o.status === "CONFIRMED"
        );
        if (found) {
          const upiIntentUrl = `upi://pay?pa=${encodeURIComponent(hostUpiHandle)}&pn=HostelSquad&am=${found.toPay}&cu=INR&tn=${encodeURIComponent(`Order ${found.orderId}`)}`;
          setPlacedOrder({
            orderId: found.orderId,
            cartId: mcpCart?.cartId ?? "",
            addressId,
            paymentMethod: "UPI",
            status: "PENDING_PAYMENT",
            paasId: `paas_${found.orderId.replace(/^ord_/, "")}`,
            transactionId: `TXN${found.orderId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase()}`,
            upiIntentUrl,
            upiQrString: upiIntentUrl,
            pollingIntervalInMs: 5000,
            maxTimeToPollForInMs: 300000,
            estimatedDelivery: selectedRestaurant.sla.slaString,
            billDetails: mcpCart?.billDetails ?? {
              itemTotal: squadSplit.itemTotal,
              deliveryFee: squadSplit.deliveryFee,
              platformFee: squadSplit.platformFee,
              taxes: 0,
              couponDiscount: squadSplit.couponDiscount,
              toPay: found.toPay,
            },
          });
          setMcpCart(null);
          setOrderNotice(
            "Network timed out. We checked your active orders and found your order, so it was not placed twice."
          );
          const payRes = await check_payment_status({ orderId: found.orderId }, handleMcpLog);
          if (payRes.response.success) {
            setPaymentData(payRes.response.structuredContent);
          }
          await pollTrackingSafely(found.orderId);
        } else {
          setOrderNotice("Order not found. Safe to try again");
        }
        return;
      }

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
        await pollTrackingSafely(orderRes.response.structuredContent.orderId);
        await get_food_orders({ addressId, activeOnly: true }, handleMcpLog);
      }
    } finally {
      isPlacingOrderRef.current = false;
      setIsLoadingMcp(false);
    }
  };

  const handleMarkMemberPaid = async (
    memberId: string,
    nextStatus: OrderPaymentStatus = "PAID"
  ) => {
    if (!placedOrder) return;
    setIsLoadingMcp(true);
    const payRes = await check_payment_status(
      { orderId: placedOrder.orderId, memberId, nextStatus },
      handleMcpLog
    );
    setIsLoadingMcp(false);
    if (payRes.response.success) {
      setPaymentData(payRes.response.structuredContent);
      publishSquadEvent({
        type: "PAYMENT_UPDATED",
        squadCode,
        memberId,
        status: nextStatus,
        timestamp: new Date().toISOString(),
      });
    }
  };

  const isTrackingInFlightRef = useRef<boolean>(false);

  const pollTrackingSafely = async (orderId: string) => {
    const now = Date.now();
    if (isTrackingInFlightRef.current || now - lastTrackAtRef.current < POLL_MS) {
      return;
    }
    isTrackingInFlightRef.current = true;
    lastTrackAtRef.current = now;
    setTrackCooldownSecs(Math.ceil(POLL_MS / 1000));
    setIsLoadingMcp(true);
    try {
      const trackRes = await track_food_order({ orderId }, handleMcpLog);
      // Anchor cooldown to completion time so mock-side latency never triggers POLL_TOO_FAST.
      lastTrackAtRef.current = Date.now();
      setTrackCooldownSecs(Math.ceil(POLL_MS / 1000));
      if (trackRes.response.success) {
        setTrackingData(trackRes.response.structuredContent);
      }
    } finally {
      isTrackingInFlightRef.current = false;
      setIsLoadingMcp(false);
    }
  };

  useEffect(() => {
    if (trackCooldownSecs <= 0) return;
    const timer = setInterval(() => {
      const remainingMs = Math.max(0, POLL_MS - (Date.now() - lastTrackAtRef.current));
      setTrackCooldownSecs(Math.ceil(remainingMs / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [trackCooldownSecs]);

  useEffect(() => {
    if (!placedOrder || trackingData?.stage === "COLLECTED") return;
    const timer = setInterval(() => {
      void pollTrackingSafely(placedOrder.orderId);
    }, POLL_MS + 500);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placedOrder?.orderId, trackingData?.stage]);

  const handleRefreshTracking = async () => {
    if (!placedOrder) return;
    await pollTrackingSafely(placedOrder.orderId);
  };

  const handleFastForwardTracking = () => {
    if (!placedOrder) return;
    setTrackingData(advanceMockOrderStage(placedOrder.orderId));
  };

  const handleReplayTracking = () => {
    if (!placedOrder || trackCooldownSecs > 0) return;
    setTrackingData(resetMockOrderStage(placedOrder.orderId));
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

  const isSelectedSlotAvailable = isSlotWithinPickupHours(
    pickupWindow,
    currentCampusPickupHours,
    currentMinutes
  );
  const nextAvailableSlot = getNextAvailablePickupWindow(
    currentCampusPickupHours,
    currentMinutes,
    pickupWindow,
    campusDateIso
  );

  const totalCartItems = sharedCart.reduce((sum, entry) => sum + entry.quantity, 0);
  const nextDisabledReason = !isSelectedSlotAvailable
    ? nextAvailableSlot
      ? `Selected pickup slot is outside campus hours (${currentCampusPickupHours}). Switch to ${nextAvailableSlot.displayLabel} to continue.`
      : `Campus gate is closed for all pickup slots (${currentCampusPickupHours}).`
    : currentStep === 1 && !restaurantChosen
      ? "Select a restaurant above to continue to Step 2."
      : currentStep === 2 && sharedCart.length === 0
        ? "Add at least 1 dish to continue to Wing-Pool."
        : currentStep === 3 && isPoolClosed && isJoinedActivePool && !customPoolStarted
          ? "Pool closed. Leave the closed pool to order with your squad, or start a new 15-min pool."
          : null;
  const canGoNext = currentStep < STEPS.length && nextDisabledReason === null;

  const progressPercent = (currentStep / STEPS.length) * 100;
  const activeStepMeta = STEPS[currentStep - 1];
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Hostel Squad Impact Receipt: ${impactReceipt.ordersBatched} ${impactReceipt.ordersBatched === 1 ? "order" : "orders"} -> 1 delivery, ₹${impactReceipt.rupeesSaved} saved per person, ~${impactReceipt.riderMinutesSaved} rider-mins saved (assumed ${RIDER_MIN_PER_DELIVERY} min per delivery) at ${selectedAddress.label}!`
  )}`;

  return (
    <div
      data-theme={midnightMode ? "midnight" : "light"}
      className={`min-h-screen overflow-x-hidden transition-colors ${
        midnightMode ? "bg-zinc-950 text-zinc-100" : "bg-slate-50 text-zinc-900"
      }`}
    >
      {/* Sticky Live Squad Summary Navbar */}
      <nav
        aria-label="Live Squad Summary"
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
          midnightMode
            ? "border-zinc-800 bg-zinc-900/95 text-zinc-100"
            : "border-orange-200 bg-white/95 text-zinc-900"
        }`}
      >
        <div className="w-full max-w-md md:max-w-3xl lg:max-w-[1440px] 2xl:max-w-[1536px] mx-auto px-3.5 md:px-6 lg:px-8 py-1.5 sm:py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`font-bold uppercase tracking-wider shrink-0 ${
                midnightMode ? "text-orange-300" : "text-[#9A3412]"
              }`}
            >
              Live Squad
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 font-bold shrink-0 ${
                midnightMode
                  ? "bg-zinc-800 border-zinc-700 text-orange-300"
                  : "bg-orange-100 border-orange-200 text-[#9A3412]"
              }`}
            >
              {livingSetup === "hostel" ? "Hostel Wing" : "PG / Flat"}
            </span>
            <span className={`hidden sm:inline truncate ${midnightMode ? "text-zinc-300" : "text-zinc-700"}`}>
              {selectedAddress.label} • {selectedRestaurant.name}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0 font-semibold">
            <span>
              Total: <strong className="font-extrabold">₹{itemTotal}</strong>
            </span>
            {itemTotal > 0 && (
              <span className={midnightMode ? "text-emerald-400 font-bold" : "text-emerald-700 font-bold"}>
                You save ₹{soloVsSquad.totalSaved} per person
              </span>
            )}
          </div>
        </div>
      </nav>

      <div
        className={`w-full max-w-md md:max-w-3xl lg:max-w-[1440px] 2xl:max-w-[1536px] mx-auto md:px-6 md:py-5 lg:px-8 lg:py-5 ${
          isDemoMode
            ? "lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start"
            : ""
        }`}
      >
        {/* Main Column */}
        <div
          className={`${isDemoMode ? "lg:col-span-8 xl:col-span-9" : ""} min-w-0 shadow-xl flex flex-col min-h-screen md:min-h-0 md:rounded-2xl md:overflow-hidden ${
            midnightMode
              ? "bg-zinc-900 text-zinc-100 border border-zinc-800"
              : "bg-white text-zinc-900"
          }`}
        >
          <header className="bg-[#C2410C] text-white px-3.5 sm:px-5 py-3 sm:py-3.5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight truncate">
                  Hostel Squad
                </h1>
                {isDemoMode && (
                  <span className="hidden sm:inline-block rounded-full bg-black/20 px-2 py-0.5 text-xs font-semibold text-orange-100">
                    {MCP_SIMULATION_LABEL}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isDemoMode && (
                  <button
                    type="button"
                    onClick={() => void handleLoadDemo()}
                    className="min-h-[44px] rounded-full bg-white px-3 text-xs font-bold text-[#9A3412] hover:bg-orange-50 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    Load demo data
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDemoModeOverride((prev) => !(prev ?? isUrlDemo))}
                  aria-pressed={isDemoMode}
                  className={`min-h-[44px] rounded-full px-2.5 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                    isDemoMode
                      ? "bg-white text-[#9A3412]"
                      : "bg-black/20 text-white hover:bg-black/30"
                  }`}
                >
                  {isDemoMode ? "Demo: ON" : "Demo Mode"}
                </button>
                <button
                  type="button"
                  onClick={() => setMidnightMode((m) => !m)}
                  aria-pressed={midnightMode}
                  aria-label="Toggle Midnight Mode"
                  title="Midnight Mode"
                  className={`min-h-[44px] min-w-[44px] rounded-full px-2.5 text-xs font-bold cursor-pointer transition-colors shrink-0 inline-flex items-center justify-center ${
                    midnightMode
                      ? "bg-zinc-950 text-amber-300 border border-amber-400/50"
                      : "bg-black/20 text-white hover:bg-black/30"
                  }`}
                >
                  <span aria-hidden="true">🌙</span>
                </button>
              </div>
            </div>

            {/* Optional Ops View Switcher in Demo Mode */}
            {isDemoMode && (
              <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-black/20 p-1">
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
                  Ops View
                </button>
              </div>
            )}

            {/* Simple Progress Indicator + Desktop Step Breadcrumbs */}
            {(!isDemoMode || activeView === "student") && (
              <div className="mt-2 space-y-2">
                <div className="flex items-center gap-3 md:hidden">
                  <span className="text-xs font-bold text-white whitespace-nowrap">
                    Step {currentStep} of {STEPS.length} ·{" "}
                    {activeStepMeta.label.replace(/^\d+\.\s*/, "")}
                  </span>
                  <div className="h-1.5 flex-1 rounded-full bg-white/25 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="hidden md:grid md:grid-cols-4 gap-2">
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
                        className={`min-h-[44px] rounded-xl px-3 text-left text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          isActive
                            ? "bg-white text-[#9A3412] shadow-xs"
                            : isDone
                              ? "bg-black/25 text-white hover:bg-black/35"
                              : "bg-black/15 text-orange-100 hover:bg-black/25"
                        }`}
                      >
                        {step.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </header>

          {isDemoMode && activeView === "ops" ? (
            <div className="ops-surface">
              <SwiggyOpsView />
            </div>
          ) : (
            <main className="flex-1 px-3.5 sm:px-5 py-3 sm:py-4 flex flex-col gap-3 sm:gap-4">

              {joinToast && (
                <div
                  role="status"
                  className="rounded-xl bg-emerald-900 text-white px-3.5 py-2.5 text-xs font-semibold"
                >
                  <span>{joinToast}</span>
                </div>
              )}

              {currentStep === 1 && (
                <Step1SquadSetup
                  demoMode={isDemoMode}
                  livingSetup={livingSetup}
                  onSwitchLivingSetup={handleSwitchLivingSetup}
                  addressId={addressId}
                  onSelectAddress={(nextAddressId) => {
                    setAddressId(nextAddressId);
                    setJoinedPoolIds({});
                    setCustomPoolStarted(false);
                  }}
                  selectedAddress={selectedAddress}
                  campusPickupHours={currentCampusPickupHours}
                  currentMinutes={currentMinutes}
                  campusDateIso={campusDateIso}
                  onChangeCampusPickupHours={(campusName, hours) =>
                    setPickupHoursByCampus((prev) => ({ ...prev, [campusName]: hours }))
                  }
                  pickupWindow={pickupWindow}
                  onSelectPickupWindow={(nextWin) => {
                    setPickupWindow(nextWin);
                    setJoinedPoolIds({});
                    setCustomPoolStarted(false);
                  }}
                  compatiblePools={compatibleHomePools}
                  poolCountdowns={poolCountdowns}
                  joinedPoolIds={joinedPoolIds}
                  onJoinPoolFromHome={(pool) => void handleJoinPoolFromHome(pool)}
                  onStartPoolFromHome={(restaurant) => void handleStartPoolFromHome(restaurant)}
                  onOrderIndependentlyFromHome={(restaurant) =>
                    void handleOrderIndependentlyFromHome(restaurant)
                  }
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
                  appliedCouponCode={appliedCouponCode}
                  onApplyCoupon={handleApplyCoupon}
                  onRefreshCart={handleRefreshCart}
                  onAddDish={handleAddDish}
                  onChangeQuantity={handleChangeQuantity}
                />
              )}

              {currentStep === 3 && (
                <Step3WingPool
                  demoMode={isDemoMode}
                  selectedRestaurantId={selectedRestaurant.id}
                  selectedRestaurantName={selectedRestaurant.name}
                  currentWing={wing}
                  addressId={addressId}
                  pickupWindow={pickupWindow}
                  selectedPoolId={activePool?.poolId ?? ""}
                  secondsLeft={activePoolSecondsLeft}
                  isPoolClosed={isPoolClosed}
                  joinedPoolIds={joinedPoolIds}
                  onTogglePool={(poolId) => void handleTogglePool(poolId)}
                  onRestartPool={handleRestartPool}
                  customPoolStarted={customPoolStarted}
                  onStartCustomPool={() => setCustomPoolStarted(true)}
                  poolMemberCount={realPayerCount}
                  soloVsSquad={soloVsSquad}
                  weeklyBudget={weeklyBudget}
                />
              )}

              {currentStep === 4 && (
                <Step4CheckoutTracking
                  demoMode={isDemoMode}
                  placedOrder={placedOrder}
                  itemTotal={squadSplit.itemTotal}
                  totalFees={squadSplit.totalFees}
                  couponDiscount={squadSplit.couponDiscount}
                  squadTotalOrder={squadTotalOrder}
                  coupons={coupons}
                  appliedCouponCode={appliedCouponCode}
                  onApplyCoupon={handleApplyCoupon}
                  dropZoneLabel={selectedAddress.label}
                  requestedPickupLabel={requestedPickupLabel}
                  estimatedArrivalLabel={baseEtaText}
                  hostMemberId={members[0]?.id ?? ""}
                  onRemovePayer={(id) => void handleRemovePayer(id)}
                  totalsChangedNeedsReview={totalsChangedNeedsReview}
                  frozenReviewTotal={frozenReviewTotal}
                  restaurantUnavailable={restaurantUnavailable}
                  onToggleRestaurantUnavailable={() =>
                    setRestaurantUnavailable((u) => !u)
                  }
                  onChooseAnotherRestaurant={() => {
                    setRestaurantUnavailable(false);
                    setCurrentStep(1);
                  }}
                  onCancelOrder={handleCancelOrRecoverOrder}
                  onStartAnotherPool={handleStartAnotherPool}
                  onOrderIndependently={handleOrderIndependentlyRecover}
                  poolLifecycleState={poolLifecycleState}
                  isPoolCancelled={isPoolCancelled}
                  onCancelPool={handleCancelPool}
                  splitMode={splitMode}
                  onChangeSplitMode={(mode) => {
                    setSplitMode(mode);
                    setFrozenReviewTotal(null);
                    setConfirmedByHost(false);
                  }}
                  memberShares={memberShares}
                  confirmedByHost={confirmedByHost}
                  onToggleConfirmedByHost={(checked) => {
                    setConfirmedByHost(checked);
                    if (checked) {
                      setFrozenReviewTotal(squadTotalOrder);
                      setTotalsChangedNeedsReview(false);
                    } else {
                      setFrozenReviewTotal(null);
                    }
                  }}
                  hostUpiHandle={hostUpiHandle}
                  onChangeHostUpiHandle={setHostUpiHandle}
                  timeoutOrderExists={timeoutOrderExists}
                  onChangeTimeoutOrderExists={setTimeoutOrderExists}
                  orderNotice={orderNotice}
                  canPlaceOrder={
                    sharedCart.length > 0 &&
                    mcpCart !== null &&
                    !restaurantUnavailable &&
                    isSelectedSlotAvailable
                  }
                  isSelectedSlotAvailable={isSelectedSlotAvailable}
                  nextAvailableSlotLabel={nextAvailableSlot?.displayLabel ?? null}
                  onSwitchToNextAvailableSlot={() => {
                    if (nextAvailableSlot) setPickupWindow(nextAvailableSlot.id);
                  }}
                  isLoadingMcp={isLoadingMcp}
                  onPlaceSquadOrder={() => void handlePlaceSquadOrder(false)}
                  onSimulateTimeoutOrder={() => void handlePlaceSquadOrder(true)}
                  paymentData={paymentData}
                  onMarkMemberPaid={handleMarkMemberPaid}
                  gateRunner={gateRunner}
                  gateRunnerMode={gateRunnerMode}
                  onChangeGateRunnerMode={setGateRunnerMode}
                  availableRepresentatives={allPayers}
                  onConfirmReassignRepresentative={(memberId) => {
                    const idx = allPayers.findIndex((p) => p.id === memberId);
                    if (idx >= 0) {
                      setGateRunnerMode("volunteer");
                      setGateRotation(idx);
                    }
                  }}
                  gateInstructions={selectedAddress.pickupInstructions}
                  campusPickupHours={currentCampusPickupHours}
                  gateDelayMins={gateDelayMins}
                  onToggleGateDelay={() => setGateDelayMins((d) => (d > 0 ? 0 : 10))}
                  labelledMeals={sharedCart}
                  onRefreshTracking={handleRefreshTracking}
                  onFastForwardTracking={handleFastForwardTracking}
                  onReplayTracking={handleReplayTracking}
                  trackCooldownSecs={trackCooldownSecs}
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
                <div className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <span>{nextDisabledReason}</span>
                  {!isSelectedSlotAvailable && nextAvailableSlot && (
                    <button
                      type="button"
                      onClick={() => setPickupWindow(nextAvailableSlot.id)}
                      className="min-h-[36px] rounded-lg bg-[#C2410C] px-3 font-bold text-white hover:bg-[#9A3412] cursor-pointer"
                    >
                      Switch to {nextAvailableSlot.displayLabel}
                    </button>
                  )}
                </div>
              )}

              <div className="sticky bottom-2 z-10 mt-auto pt-2 flex items-center justify-between gap-3 bg-inherit pb-1">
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

          {isDemoMode && (
            <MobileMcpInspectorDrawer
              logs={mcpLogs}
              open={inspectorOpen}
              onToggle={() => setInspectorOpen((o) => !o)}
            />
          )}
        </div>

        {/* Desktop Side Panel (lg+, Demo Mode only) */}
        {isDemoMode && (
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 min-w-0">
            <div className="lg:sticky lg:top-16">
              <DesktopMcpInspectorPanel logs={mcpLogs} onClear={() => setMcpLogs([])} />
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
