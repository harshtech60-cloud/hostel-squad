/**
 * Simulated, mirrors official schema — Swiggy Food MCP (`https://mcp.swiggy.com/food`)
 *
 * Implements 11 Food MCP tools with 400–800 ms simulated latency,
 * deterministic Blend Score computation, per-restaurant Wing-Pools,
 * real fee-split math, Dues Ledger, Gate Runner, Weekly Budget Guardrail,
 * and Impact Receipt helpers.
 */

import { computeSplit } from "./splitMath";

export const MCP_SIMULATION_LABEL = "Simulated, mirrors official schema" as const;
export const SWIGGY_FOOD_MCP_ENDPOINT = "https://mcp.swiggy.com/food" as const;

export type SwiggyFoodMcpToolName =
  | "search_restaurants"
  | "search_menu"
  | "get_addresses"
  | "get_food_cart"
  | "update_food_cart"
  | "fetch_food_coupons"
  | "apply_food_coupon"
  | "place_food_order"
  | "check_payment_status"
  | "track_food_order"
  | "get_food_orders";

export type McpLogStatus = "pending" | "success" | "error";

export interface SwiggyMcpLogEntry<TReq = unknown, TRes = unknown> {
  id: string;
  timestamp: string;
  endpoint: typeof SWIGGY_FOOD_MCP_ENDPOINT;
  label: typeof MCP_SIMULATION_LABEL;
  toolName: SwiggyFoodMcpToolName;
  status: McpLogStatus;
  durationMs: number;
  requestPayload: TReq;
  responsePayload: TRes | null;
}

export type McpLogListener = (entry: SwiggyMcpLogEntry) => void;

export interface SwiggyMcpResponse<TData> {
  success: boolean;
  structuredContent: TData;
  error?: {
    code: string;
    message: string;
  };
}

export interface SwiggyMcpCallResult<TData, TReq = unknown> {
  response: SwiggyMcpResponse<TData>;
  log: SwiggyMcpLogEntry<TReq, SwiggyMcpResponse<TData>>;
}

// ---------------------------------------------------------------------------
// Living Setup, Drop-Points & Squad Member Types (First Name + Wing Only)
// ---------------------------------------------------------------------------

export type LivingSetup = "hostel" | "pg_flat";
export type MoodTag = "spicy" | "comfort" | "quick" | "healthy";
export type DietPreference = "veg" | "non-veg" | "any";

export interface MemberPreferences {
  id: string;
  firstName: string;
  wing: string;
  verifiedEmail: boolean;
  diet: DietPreference;
  budgetCap: number;
  mood: MoodTag;
}

export interface VerifiedAddress {
  addressId: string;
  label: string;
  setup: LivingSetup;
  campusName: string;
  recipientFirstName: string;
  wing: string;
  gateNote: string;
  pickupHours: string;
  pickupInstructions: string;
  etaSavedMins: number;
  timezone: string;
}

// ---------------------------------------------------------------------------
// Restaurant & Menu Models
// ---------------------------------------------------------------------------

export type AvailabilityStatus = "OPEN" | "CLOSED" | "BUSY";

export interface RestaurantSla {
  deliveryTime: number;
  slaString: string;
}

export interface SwiggyRestaurant {
  id: string;
  name: string;
  cuisines: string[];
  areaName: string;
  avgRating: number;
  availabilityStatus: AvailabilityStatus;
  sla: RestaurantSla;
  costForTwo: number;
  costForTwoMessage: string;
  perHeadEstimate: number;
  isVegOnly: boolean;
  moodTags: MoodTag[];
  imageUrl: string;
}

export interface MenuItem {
  menu_item_id: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  inStock: boolean;
  moodTags: MoodTag[];
  imageUrl: string;
}

export interface SwiggyMenuCategory {
  categoryId: string;
  name: string;
  items: MenuItem[];
}

// ---------------------------------------------------------------------------
// Official Food MCP Tool Parameter & Response Schemas
// ---------------------------------------------------------------------------

export interface SearchRestaurantsParams {
  addressId?: string;
  query?: string;
  latitude?: number;
  longitude?: number;
}

export interface SearchRestaurantsData {
  addressId: string;
  restaurants: SwiggyRestaurant[];
}

export interface SearchMenuParams {
  restaurantId: string;
  query?: string;
  addressId?: string;
}

export interface SearchMenuData {
  restaurantId: string;
  restaurantName: string;
  categories: SwiggyMenuCategory[];
  items: MenuItem[];
}

export interface GetAddressesParams {
  livingSetup?: LivingSetup;
}

export interface GetAddressesData {
  addresses: VerifiedAddress[];
}

export interface CartItemInput {
  menu_item_id: string;
  quantity: number;
  variation_id?: string;
}

export interface GetFoodCartParams {
  addressId?: string;
  currentCart?: FoodCartData | null;
}

export interface UpdateFoodCartParams {
  addressId?: string;
  restaurantId: string;
  restaurantName: string;
  cartItems: CartItemInput[];
  currentCart?: FoodCartData | null;
}

export interface CartLineItem {
  menu_item_id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface BillDetails {
  itemTotal: number;
  deliveryFee: number;
  platformFee: number;
  taxes: number;
  couponDiscount: number;
  toPay: number;
}

export interface FoodCartData {
  cartId: string;
  addressId: string;
  restaurantId: string;
  restaurantName: string;
  items: CartLineItem[];
  billDetails: BillDetails;
}

export interface FetchFoodCouponsParams {
  cartId?: string;
  restaurantId: string;
  itemTotal: number;
}

export interface FoodCoupon {
  code: string;
  title: string;
  discountAmount: number;
  minOrderValue: number;
  eligible: boolean;
}

export interface FetchFoodCouponsData {
  restaurantId: string;
  coupons: FoodCoupon[];
}

export type SwiggyPaymentMethod = "UPI" | "Cash" | "SwiggyPay";

export interface PlaceFoodOrderMemberPayment {
  memberId: string;
  firstName: string;
  wing: string;
  amount: number;
}

export interface PlaceFoodOrderParams {
  addressId: string;
  paymentMethod: SwiggyPaymentMethod;
  confirmedByHost: boolean;
  currentCart?: FoodCartData | null;
  totalAmount?: number;
  memberShares?: PlaceFoodOrderMemberPayment[];
  upiHandle?: string;
  note?: string;
  simulateTimeout?: boolean;
  timeoutOrderExists?: boolean;
}

export type OrderPaymentStatus = "PENDING_PAYMENT" | "PAID" | "FAILED" | "EXPIRED";

export interface PlaceFoodOrderData {
  orderId: string;
  cartId: string;
  addressId: string;
  paymentMethod: SwiggyPaymentMethod;
  status: OrderPaymentStatus | "CONFIRMED";
  paasId?: string;
  transactionId?: string;
  upiIntentUrl?: string;
  upiQrString?: string;
  pollingIntervalInMs?: number;
  maxTimeToPollForInMs?: number;
  paymentExpiresAt?: string;
  estimatedDelivery: string;
  billDetails: BillDetails;
}

export interface ApplyFoodCouponParams {
  cartId?: string;
  addressId?: string;
  couponCode: string;
  currentCart?: FoodCartData | null;
}

export interface ApplyFoodCouponData {
  applied: boolean;
  couponCode: string;
  discountAmount: number;
  cart: FoodCartData | null;
}

export interface GetFoodOrdersParams {
  addressId: string;
  activeOnly?: boolean;
  orderCount?: number;
}

export interface FoodOrderSummary {
  orderId: string;
  restaurantName: string;
  status: OrderPaymentStatus | "CONFIRMED" | "DELIVERED";
  toPay: number;
  itemCount: number;
  placedAt: string;
}

export interface GetFoodOrdersData {
  orders: FoodOrderSummary[];
}

export function formatPaymentStatus(status: OrderPaymentStatus | "CONFIRMED"): string {
  if (status === "PAID") return "Paid";
  if (status === "FAILED") return "Failed";
  if (status === "EXPIRED") return "Expired";
  if (status === "CONFIRMED") return "Confirmed";
  return "Pending";
}

export interface CheckPaymentStatusParams {
  orderId: string;
  memberId?: string;
  nextStatus?: OrderPaymentStatus;
}

export interface MemberPaymentRecord {
  memberId: string;
  firstName: string;
  wing: string;
  amount: number;
  status: OrderPaymentStatus;
}

export interface CheckPaymentStatusData {
  orderId: string;
  overallStatus: OrderPaymentStatus;
  members: MemberPaymentRecord[];
}

export interface TrackFoodOrderParams {
  orderId: string;
}

export const POLL_MS = 10_000 as const;

export type DeliveryTrackingStage =
  | "CONFIRMED"
  | "PREPARING"
  | "ON_THE_WAY"
  | "ARRIVING_AT_GATE"
  | "READY_FOR_PICKUP"
  | "COLLECTED";

export interface TrackFoodOrderData {
  orderId: string;
  restaurantName: string;
  stage: DeliveryTrackingStage;
  etaMinutes: number;
  dropZoneLabel: string;
  trackUrl: string;
}

// ---------------------------------------------------------------------------
// Mock Campus Data (Verified Gate Drop Zones, Restaurants, Menus, Wing-Pools)
// ---------------------------------------------------------------------------

export const VERIFIED_GATE_ADDRESSES: readonly VerifiedAddress[] = [
  {
    addressId: "addr_hostel_main_gate",
    label: "Main Hostel Gate Drop Zone",
    setup: "hostel",
    campusName: "North Campus Hostels",
    recipientFirstName: "Aarav",
    wing: "Hostel H4 - Wing B",
    gateNote: "Zero gate-wait for riders",
    pickupHours: "07:00 AM – 02:00 AM",
    pickupInstructions: "Riders drop at Security Barrier #1 only (no campus block entry).",
    etaSavedMins: 8,
    timezone: "Asia/Kolkata",
  },
  {
    addressId: "addr_hostel_wing_b",
    label: "Hostel H4 - Wing B Gate",
    setup: "hostel",
    campusName: "North Campus Hostels",
    recipientFirstName: "Aarav",
    wing: "Hostel H4 - Wing B",
    gateNote: "Common lobby handoff",
    pickupHours: "07:00 AM – 02:00 AM",
    pickupInstructions: "Meet rider at H4 outer perimeter gate; student ID required after 10 PM.",
    etaSavedMins: 5,
    timezone: "Asia/Kolkata",
  },
  {
    addressId: "addr_pg_caretaker",
    label: "Sunrise PG Main Gate",
    setup: "pg_flat",
    campusName: "South Campus PG Cluster",
    recipientFirstName: "Priya",
    wing: "Sunrise PG - North Lane",
    gateNote: "Caretaker desk drop",
    pickupHours: "08:00 AM – 11:30 PM",
    pickupInstructions: "Leave labelled packets at Caretaker Desk; no floor access for riders.",
    etaSavedMins: 7,
    timezone: "Asia/Kolkata",
  },
  {
    addressId: "addr_flat_cluster",
    label: "Block C Flats Entry Gate",
    setup: "pg_flat",
    campusName: "South Campus PG Cluster",
    recipientFirstName: "Rohan",
    wing: "Block C Flats",
    gateNote: "Zero lift-wait for riders",
    pickupHours: "08:00 AM – 11:30 PM",
    pickupInstructions: "Handover at Block C guard kiosk; riders stay outside main gate.",
    etaSavedMins: 6,
    timezone: "Asia/Kolkata",
  },
] as const;

export const DEFAULT_SQUAD_MEMBERS: readonly MemberPreferences[] = [
  {
    id: "mem_aarav",
    firstName: "Aarav",
    wing: "Hostel H4 - Wing B",
    verifiedEmail: true,
    diet: "veg",
    budgetCap: 120,
    mood: "spicy",
  },
  {
    id: "mem_priya",
    firstName: "Priya",
    wing: "Hostel H4 - Wing B",
    verifiedEmail: true,
    diet: "veg",
    budgetCap: 130,
    mood: "comfort",
  },
  {
    id: "mem_rohan",
    firstName: "Rohan",
    wing: "Hostel H4 - Wing B",
    verifiedEmail: true,
    diet: "any",
    budgetCap: 150,
    mood: "quick",
  },
] as const;

function foodThumb(emoji: string, fromHex: string, toHex: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${fromHex}"/><stop offset="100%" stop-color="${toHex}"/></linearGradient></defs><rect width="160" height="160" rx="24" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-size="68">${emoji}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const CAMPUS_RESTAURANTS: readonly SwiggyRestaurant[] = [
  {
    id: "rest_campus_101",
    name: "Midnight Maggi & Chai Point",
    cuisines: ["Snacks", "Maggi", "Beverages"],
    areaName: "Hostel Gate 2, Campus Road",
    avgRating: 4.5,
    availabilityStatus: "OPEN",
    sla: { deliveryTime: 16, slaString: "15-20 MINS" },
    costForTwo: 17000,
    costForTwoMessage: "₹170 FOR TWO",
    perHeadEstimate: 85,
    isVegOnly: true,
    moodTags: ["spicy", "quick", "comfort"],
    imageUrl: foodThumb("🍜", "#FFF7ED", "#FED7AA"),
  },
  {
    id: "rest_campus_102",
    name: "Sharma Ji Paratha & Thali House",
    cuisines: ["North Indian", "Thalis", "Home Food"],
    areaName: "North Campus Market",
    avgRating: 4.3,
    availabilityStatus: "OPEN",
    sla: { deliveryTime: 22, slaString: "20-25 MINS" },
    costForTwo: 24000,
    costForTwoMessage: "₹240 FOR TWO",
    perHeadEstimate: 120,
    isVegOnly: true,
    moodTags: ["comfort", "healthy"],
    imageUrl: foodThumb("🥘", "#FEF3C7", "#FDE68A"),
  },
  {
    id: "rest_campus_103",
    name: "Biryani & Roll Adda",
    cuisines: ["Biryani", "Rolls", "Mughlai"],
    areaName: "Student Plaza, Main Gate",
    avgRating: 4.2,
    availabilityStatus: "OPEN",
    sla: { deliveryTime: 25, slaString: "25-30 MINS" },
    costForTwo: 28000,
    costForTwoMessage: "₹280 FOR TWO",
    perHeadEstimate: 140,
    isVegOnly: false,
    moodTags: ["spicy", "quick"],
    imageUrl: foodThumb("🍛", "#FFEDD5", "#FDBA74"),
  },
  {
    id: "rest_campus_104",
    name: "South Campus Dosa Corner",
    cuisines: ["South Indian", "Tiffin", "Filter Coffee"],
    areaName: "Academic Block Lane",
    avgRating: 4.6,
    availabilityStatus: "OPEN",
    sla: { deliveryTime: 18, slaString: "15-20 MINS" },
    costForTwo: 19000,
    costForTwoMessage: "₹190 FOR TWO",
    perHeadEstimate: 95,
    isVegOnly: true,
    moodTags: ["healthy", "quick", "comfort"],
    imageUrl: foodThumb("🥞", "#ECFDF5", "#A7F3D0"),
  },
] as const;

export const CAMPUS_MENUS: Record<string, SwiggyMenuCategory[]> = {
  rest_campus_101: [
    {
      categoryId: "cat_101_maggi",
      name: "Hot Maggi & Fries",
      items: [
        {
          menu_item_id: "item_101_1",
          name: "Classic Masala Maggi",
          description: "Steaming hot masala Maggi with green peas and butter.",
          price: 60,
          isVeg: true,
          inStock: true,
          moodTags: ["spicy", "quick", "comfort"],
          imageUrl: foodThumb("🍜", "#FFF7ED", "#FED7AA"),
        },
        {
          menu_item_id: "item_101_2",
          name: "Double Cheese Corn Maggi",
          description: "Creamy cheese-loaded Maggi with sweet corn and chili flakes.",
          price: 95,
          isVeg: true,
          inStock: true,
          moodTags: ["comfort", "quick"],
          imageUrl: foodThumb("🧀", "#FEF3C7", "#FDE68A"),
        },
        {
          menu_item_id: "item_101_3",
          name: "Peri Peri Fries",
          description: "Crispy French fries tossed in spicy peri-peri seasoning.",
          price: 110,
          isVeg: true,
          inStock: true,
          moodTags: ["spicy", "quick"],
          imageUrl: foodThumb("🍟", "#FFEDD5", "#FDBA74"),
        },
      ],
    },
    {
      categoryId: "cat_101_chai",
      name: "Chai & Sips",
      items: [
        {
          menu_item_id: "item_101_4",
          name: "Bun Maska & Adrak Chai",
          description: "Toasted sweet bun with butter and freshly brewed ginger tea.",
          price: 75,
          isVeg: true,
          inStock: true,
          moodTags: ["comfort", "quick"],
          imageUrl: foodThumb("🫖", "#FEF3C7", "#FCD34D"),
        },
        {
          menu_item_id: "item_101_5",
          name: "Hostel Cold Coffee",
          description: "Chilled blended coffee topped with cocoa.",
          price: 85,
          isVeg: true,
          inStock: true,
          moodTags: ["quick", "comfort"],
          imageUrl: foodThumb("🧋", "#F3E8FF", "#DDD6FE"),
        },
      ],
    },
  ],
  rest_campus_102: [
    {
      categoryId: "cat_102_meals",
      name: "Parathas & Home Thalis",
      items: [
        {
          menu_item_id: "item_102_1",
          name: "2 Aloo Pyaz Paratha + Curd",
          description: "Two crisp tandoori parathas with fresh curd & pickle.",
          price: 110,
          isVeg: true,
          inStock: true,
          moodTags: ["comfort", "healthy"],
          imageUrl: foodThumb("🫓", "#FEF3C7", "#FDE68A"),
        },
        {
          menu_item_id: "item_102_2",
          name: "Hostel Mini Veg Thali",
          description: "Dal fry, seasonal sabzi, 4 rotis, jeera rice, and salad.",
          price: 149,
          isVeg: true,
          inStock: true,
          moodTags: ["comfort", "healthy"],
          imageUrl: foodThumb("🥘", "#FFEDD5", "#FED7AA"),
        },
        {
          menu_item_id: "item_102_3",
          name: "Rajma Chawal Bowl",
          description: "Slow-cooked Punjabi rajma served over steamed basmati rice.",
          price: 120,
          isVeg: true,
          inStock: true,
          moodTags: ["comfort", "healthy"],
          imageUrl: foodThumb("🍚", "#FEE2E2", "#FECACA"),
        },
        {
          menu_item_id: "item_102_4",
          name: "Masala Chaas",
          description: "Chilled spiced buttermilk with roasted cumin.",
          price: 40,
          isVeg: true,
          inStock: true,
          moodTags: ["healthy", "quick"],
          imageUrl: foodThumb("🥛", "#ECFDF5", "#A7F3D0"),
        },
      ],
    },
  ],
  rest_campus_103: [
    {
      categoryId: "cat_103_biryani",
      name: "Biryani & Rolls",
      items: [
        {
          menu_item_id: "item_103_1",
          name: "Half Chicken Dum Biryani",
          description: "Aromatic Hyderabadi-style chicken biryani with salan.",
          price: 175,
          isVeg: false,
          inStock: true,
          moodTags: ["spicy", "comfort"],
          imageUrl: foodThumb("🍛", "#FFEDD5", "#FDBA74"),
        },
        {
          menu_item_id: "item_103_2",
          name: "Double Egg Kathi Roll",
          description: "Flaky paratha layered with double egg and mint chutney.",
          price: 115,
          isVeg: false,
          inStock: true,
          moodTags: ["spicy", "quick"],
          imageUrl: foodThumb("🌯", "#FEF3C7", "#FDE68A"),
        },
        {
          menu_item_id: "item_103_3",
          name: "Paneer Tikka Roll",
          description: "Char-grilled paneer cubes rolled with peppers.",
          price: 125,
          isVeg: true,
          inStock: true,
          moodTags: ["spicy", "quick"],
          imageUrl: foodThumb("🥙", "#FFF7ED", "#FED7AA"),
        },
        {
          menu_item_id: "item_103_4",
          name: "Boondi Raita",
          description: "Cool yogurt whisked with crispy boondi.",
          price: 45,
          isVeg: true,
          inStock: true,
          moodTags: ["healthy", "comfort"],
          imageUrl: foodThumb("🥣", "#ECFDF5", "#A7F3D0"),
        },
      ],
    },
  ],
  rest_campus_104: [
    {
      categoryId: "cat_104_tiffin",
      name: "South Indian Tiffins",
      items: [
        {
          menu_item_id: "item_104_1",
          name: "Butter Masala Dosa",
          description: "Crispy golden dosa with potato masala, sambar, and chutneys.",
          price: 110,
          isVeg: true,
          inStock: true,
          moodTags: ["comfort", "healthy"],
          imageUrl: foodThumb("🥞", "#FEF3C7", "#FDE68A"),
        },
        {
          menu_item_id: "item_104_2",
          name: "3 Idli + 1 Medu Vada Combo",
          description: "Steamed fluffy idlis and crispy vada with hot sambar.",
          price: 85,
          isVeg: true,
          inStock: true,
          moodTags: ["healthy", "quick"],
          imageUrl: foodThumb("🍩", "#ECFDF5", "#A7F3D0"),
        },
        {
          menu_item_id: "item_104_3",
          name: "Onion Tomato Uttapam",
          description: "Thick savoury pancake topped with onions and tomatoes.",
          price: 105,
          isVeg: true,
          inStock: true,
          moodTags: ["healthy", "comfort"],
          imageUrl: foodThumb("🫓", "#FFEDD5", "#FED7AA"),
        },
        {
          menu_item_id: "item_104_4",
          name: "Madras Filter Coffee",
          description: "Authentic frothy decoction filter coffee.",
          price: 45,
          isVeg: true,
          inStock: true,
          moodTags: ["quick", "comfort"],
          imageUrl: foodThumb("☕", "#FEF3C7", "#FCD34D"),
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Per-Restaurant Wing-Pools (First Name + Wing Only, Real Fee Numbers)
// ---------------------------------------------------------------------------

export interface WingPoolMemberItem {
  menu_item_id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface WingPoolMember {
  id: string;
  firstName: string;
  wing: string;
  items: WingPoolMemberItem[];
}

export type PickupWindow = "now" | "lunch_1pm" | "lunch_130pm" | "night_1030pm";

export interface PickupWindowMeta {
  id: PickupWindow;
  label: string;
  rangeLabel: string;
  startMins: number;
  endMins: number;
}

export const PICKUP_WINDOWS: readonly PickupWindowMeta[] = [
  { id: "now", label: "ASAP Pickup", rangeLabel: "Next 20–30 mins", startMins: -1, endMins: -1 },
  {
    id: "lunch_1pm",
    label: "1:00–1:30 PM",
    rangeLabel: "1:00 PM – 1:30 PM",
    startMins: 13 * 60,
    endMins: 13 * 60 + 30,
  },
  {
    id: "lunch_130pm",
    label: "1:15–1:45 PM",
    rangeLabel: "1:15 PM – 1:45 PM",
    startMins: 13 * 60 + 15,
    endMins: 13 * 60 + 45,
  },
  {
    id: "night_1030pm",
    label: "10:30–11:00 PM",
    rangeLabel: "10:30 PM – 11:00 PM",
    startMins: 22 * 60 + 30,
    endMins: 23 * 60,
  },
] as const;

export function doPickupWindowsOverlap(a: PickupWindow, b: PickupWindow): boolean {
  if (a === b) return true;
  const metaA = PICKUP_WINDOWS.find((w) => w.id === a);
  const metaB = PICKUP_WINDOWS.find((w) => w.id === b);
  if (!metaA || !metaB) return false;
  if (metaA.startMins < 0 || metaB.startMins < 0) return false;
  return metaA.startMins < metaB.endMins && metaB.startMins < metaA.endMins;
}

function parseTimeToMins(timeStr: string): number | null {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]) % 12;
  const mins = Number(match[2]);
  if (match[3].toUpperCase() === "PM") hours += 12;
  return hours * 60 + mins;
}

export function isSlotWithinPickupHours(
  windowId: PickupWindow,
  pickupHours: string,
  nowMinutes?: number
): boolean {
  const parts = pickupHours.split(/[–-]/);
  if (parts.length !== 2) return true;
  const openMins = parseTimeToMins(parts[0]);
  const closeMins = parseTimeToMins(parts[1]);
  if (openMins === null || closeMins === null) return true;

  const isOvernight = closeMins <= openMins;

  if (windowId === "now") {
    if (nowMinutes === undefined) return true;
    if (isOvernight) {
      return nowMinutes >= openMins || nowMinutes <= closeMins;
    }
    return nowMinutes >= openMins && nowMinutes <= closeMins;
  }

  const slot = PICKUP_WINDOWS.find((w) => w.id === windowId);
  if (!slot || slot.startMins < 0) return true;

  // Handle overnight window (e.g. 07:00 AM – 02:00 AM)
  if (isOvernight) {
    return slot.startMins >= openMins || slot.endMins <= closeMins;
  }
  return slot.startMins >= openMins && slot.endMins <= closeMins;
}

export interface NextAvailablePickupSlot {
  id: PickupWindow;
  label: string;
  displayLabel: string;
  isNextDay: boolean;
  dateLabel: string | null;
}

export function getCampusLocalTimeParts(
  timeZone: string,
  date: Date = new Date()
): { minutes: number; dateIso: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const rawHour = Number(get("hour"));
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(get("minute"));
  return {
    minutes: hour * 60 + minute,
    dateIso: `${year}-${month}-${day}`,
  };
}

function formatNextDayDateLabel(dateIso?: string): string | null {
  if (!dateIso) return null;
  const match = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const utcDate = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + 1));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(utcDate);
}

export function getNextAvailablePickupWindow(
  pickupHours: string,
  nowMinutes?: number,
  excludeWindowId?: PickupWindow,
  campusDateIso?: string
): NextAvailablePickupSlot | null {
  // 1. Check upcoming slots today (never suggest a past scheduled slot)
  for (const win of PICKUP_WINDOWS) {
    if (win.id === excludeWindowId) continue;
    if (!isSlotWithinPickupHours(win.id, pickupHours, nowMinutes)) continue;
    if (win.id !== "now" && nowMinutes !== undefined && win.startMins <= nowMinutes) {
      continue;
    }
    return {
      id: win.id,
      label: win.label,
      displayLabel: win.label,
      isNextDay: false,
      dateLabel: null,
    };
  }

  // 2. If no upcoming slot remains today, offer the earliest valid scheduled slot tomorrow with its date
  const nextDateLabel = formatNextDayDateLabel(campusDateIso);
  for (const win of PICKUP_WINDOWS) {
    if (win.id === "now") continue;
    if (!isSlotWithinPickupHours(win.id, pickupHours)) continue;
    const suffix = nextDateLabel ? `Tomorrow, ${nextDateLabel}` : "Tomorrow";
    return {
      id: win.id,
      label: win.label,
      displayLabel: `${win.label} (${suffix})`,
      isNextDay: true,
      dateLabel: nextDateLabel,
    };
  }

  return null;
}

export interface WingPool {
  poolId: string;
  restaurantId: string;
  restaurantName: string;
  wing: string;
  addressId: string;
  pickupWindow: PickupWindow;
  closesAtSeconds: number;
  joinedMembers: WingPoolMember[];
  deliveryFee: number;
  platformFee: number;
}

export const OPEN_WING_POOLS: readonly WingPool[] = [
  {
    poolId: "pool_maggi_h4",
    restaurantId: "rest_campus_101",
    restaurantName: "Midnight Maggi & Chai Point",
    wing: "Hostel H4 - Wing B",
    addressId: "addr_hostel_main_gate",
    pickupWindow: "now",
    closesAtSeconds: 480, // 8:00 countdown
    joinedMembers: [
      {
        id: "wm_1",
        firstName: "Kabir",
        wing: "Hostel H4 - Wing B",
        items: [{ menu_item_id: "item_101_1", name: "Classic Masala Maggi", price: 60, quantity: 1 }],
      },
      {
        id: "wm_2",
        firstName: "Neha",
        wing: "Hostel H4 - Wing B",
        items: [{ menu_item_id: "item_101_4", name: "Bun Maska & Adrak Chai", price: 75, quantity: 1 }],
      },
      {
        id: "wm_3",
        firstName: "Dev",
        wing: "Hostel H4 - Wing B",
        items: [{ menu_item_id: "item_101_5", name: "Hostel Cold Coffee", price: 85, quantity: 1 }],
      },
    ],
    deliveryFee: 40,
    platformFee: 18,
  },
  {
    poolId: "pool_paratha_h4",
    restaurantId: "rest_campus_102",
    restaurantName: "Sharma Ji Paratha & Thali House",
    wing: "Hostel H4 - Wing B",
    addressId: "addr_hostel_main_gate",
    pickupWindow: "lunch_1pm",
    closesAtSeconds: 600,
    joinedMembers: [
      {
        id: "wm_4",
        firstName: "Sanya",
        wing: "Hostel H4 - Wing B",
        items: [{ menu_item_id: "item_102_1", name: "2 Aloo Pyaz Paratha + Curd", price: 110, quantity: 1 }],
      },
      {
        id: "wm_5",
        firstName: "Vikram",
        wing: "Hostel H4 - Wing B",
        items: [{ menu_item_id: "item_102_3", name: "Rajma Chawal Bowl", price: 120, quantity: 1 }],
      },
    ],
    deliveryFee: 40,
    platformFee: 18,
  },
  {
    poolId: "pool_biryani_h4",
    restaurantId: "rest_campus_103",
    restaurantName: "Biryani & Roll Adda",
    wing: "Hostel H4 - Wing B",
    addressId: "addr_hostel_wing_b",
    pickupWindow: "now",
    closesAtSeconds: 540,
    joinedMembers: [
      {
        id: "wm_9",
        firstName: "Ishaan",
        wing: "Hostel H4 - Wing B",
        items: [{ menu_item_id: "item_103_2", name: "Double Egg Kathi Roll", price: 115, quantity: 1 }],
      },
      {
        id: "wm_10",
        firstName: "Tanya",
        wing: "Hostel H4 - Wing B",
        items: [{ menu_item_id: "item_103_3", name: "Paneer Tikka Roll", price: 125, quantity: 1 }],
      },
    ],
    deliveryFee: 40,
    platformFee: 18,
  },
  {
    poolId: "pool_dosa_h4",
    restaurantId: "rest_campus_104",
    restaurantName: "South Campus Dosa Corner",
    wing: "Hostel H4 - Wing B",
    addressId: "addr_hostel_main_gate",
    pickupWindow: "now",
    closesAtSeconds: 450,
    joinedMembers: [
      {
        id: "wm_11",
        firstName: "Riya",
        wing: "Hostel H4 - Wing B",
        items: [{ menu_item_id: "item_104_1", name: "Butter Masala Dosa", price: 110, quantity: 1 }],
      },
      {
        id: "wm_12",
        firstName: "Arjun",
        wing: "Hostel H4 - Wing B",
        items: [{ menu_item_id: "item_104_2", name: "3 Idli + 1 Medu Vada Combo", price: 85, quantity: 1 }],
      },
    ],
    deliveryFee: 40,
    platformFee: 18,
  },
  {
    poolId: "pool_maggi_pg",
    restaurantId: "rest_campus_101",
    restaurantName: "Midnight Maggi & Chai Point",
    wing: "Sunrise PG - North Lane",
    addressId: "addr_pg_caretaker",
    pickupWindow: "night_1030pm",
    closesAtSeconds: 510,
    joinedMembers: [
      {
        id: "wm_13",
        firstName: "Siddharth",
        wing: "Sunrise PG - North Lane",
        items: [{ menu_item_id: "item_101_2", name: "Double Cheese Corn Maggi", price: 95, quantity: 1 }],
      },
      {
        id: "wm_14",
        firstName: "Nikhil",
        wing: "Sunrise PG - North Lane",
        items: [{ menu_item_id: "item_101_4", name: "Bun Maska & Adrak Chai", price: 75, quantity: 1 }],
      },
    ],
    deliveryFee: 40,
    platformFee: 18,
  },
  {
    poolId: "pool_dosa_pg",
    restaurantId: "rest_campus_104",
    restaurantName: "South Campus Dosa Corner",
    wing: "Sunrise PG - North Lane",
    addressId: "addr_pg_caretaker",
    pickupWindow: "now",
    closesAtSeconds: 420,
    joinedMembers: [
      {
        id: "wm_6",
        firstName: "Ananya",
        wing: "Sunrise PG - North Lane",
        items: [{ menu_item_id: "item_104_1", name: "Butter Masala Dosa", price: 110, quantity: 1 }],
      },
      {
        id: "wm_7",
        firstName: "Karan",
        wing: "Sunrise PG - North Lane",
        items: [{ menu_item_id: "item_104_2", name: "3 Idli + 1 Medu Vada Combo", price: 85, quantity: 1 }],
      },
      {
        id: "wm_8",
        firstName: "Meera",
        wing: "Sunrise PG - North Lane",
        items: [{ menu_item_id: "item_104_4", name: "Madras Filter Coffee", price: 45, quantity: 1 }],
      },
    ],
    deliveryFee: 40,
    platformFee: 18,
  },
] as const;

export type PoolLifecycleState =
  | "Open"
  | "Closing Soon"
  | "Awaiting Confirmation"
  | "Payment Pending"
  | "Confirmed"
  | "Expired"
  | "Cancelled";

export function getPoolLifecycleState(params: {
  isCancelled: boolean;
  isPoolClosed: boolean;
  secondsLeft: number;
  hasPlacedOrder: boolean;
  isAllPaid: boolean;
  isAwaitingConfirmation: boolean;
}): PoolLifecycleState {
  if (params.isCancelled) return "Cancelled";
  if (params.hasPlacedOrder) {
    return params.isAllPaid ? "Confirmed" : "Payment Pending";
  }
  if (params.isPoolClosed) return "Expired";
  if (params.isAwaitingConfirmation) return "Awaiting Confirmation";
  if (params.secondsLeft > 0 && params.secondsLeft <= 120) return "Closing Soon";
  return "Open";
}

export function findCompatiblePools(
  pools: readonly WingPool[],
  filter: {
    wing: string;
    addressId: string;
    pickupWindow: PickupWindow;
    restaurantId?: string;
    campusPickupHours?: string;
    nowMinutes?: number;
  }
): WingPool[] {
  return pools.filter(
    (pool) =>
      pool.wing === filter.wing &&
      pool.addressId === filter.addressId &&
      doPickupWindowsOverlap(pool.pickupWindow, filter.pickupWindow) &&
      (filter.campusPickupHours === undefined ||
        isSlotWithinPickupHours(pool.pickupWindow, filter.campusPickupHours, filter.nowMinutes)) &&
      (filter.restaurantId === undefined || pool.restaurantId === filter.restaurantId)
  );
}

// ---------------------------------------------------------------------------
// Deterministic Blend Score (No Fake AI Claims)
// ---------------------------------------------------------------------------

export interface BlendScoreResult {
  score: number;
  reasons: string[];
  matchedDishes: MenuItem[];
}

export function computeBlendScore(
  restaurant: SwiggyRestaurant,
  menuItems: readonly MenuItem[],
  members: readonly MemberPreferences[]
): BlendScoreResult {
  if (members.length === 0 || menuItems.length === 0) {
    return { score: 0, reasons: ["No member preferences provided"], matchedDishes: [] };
  }

  const requiresVeg = members.some((m) => m.diet === "veg");
  const vegDishes = menuItems.filter((item) => item.isVeg);
  const dietCompatibleCount = requiresVeg ? vegDishes.length : menuItems.length;
  const dietRatio = dietCompatibleCount / menuItems.length;
  const dietPoints = Math.round(dietRatio * 40);

  const avgBudgetCap = Math.round(
    members.reduce((sum, m) => sum + m.budgetCap, 0) / members.length
  );
  const minBudgetCap = Math.min(...members.map((m) => m.budgetCap));
  const affordableDishes = menuItems.filter(
    (item) => item.price <= avgBudgetCap && (!requiresVeg || item.isVeg)
  );
  const budgetRatio = Math.min(1, affordableDishes.length / Math.max(1, members.length));
  const budgetPoints = Math.round(budgetRatio * 35);

  const memberMoods = new Set(members.map((m) => m.mood));
  const moodMatchedDishes = affordableDishes.filter((item) =>
    item.moodTags.some((tag) => memberMoods.has(tag))
  );
  const restaurantMoodHits = restaurant.moodTags.filter((tag) => memberMoods.has(tag)).length;
  const moodPoints = Math.min(
    25,
    Math.round((moodMatchedDishes.length > 0 ? 15 : 0) + restaurantMoodHits * 5)
  );

  const score = Math.min(100, Math.max(0, dietPoints + budgetPoints + moodPoints));
  const matchedDishes = moodMatchedDishes.length > 0 ? moodMatchedDishes : affordableDishes;

  const reasons: string[] = [];
  if (requiresVeg) {
    const pct = Math.round(dietRatio * 100);
    reasons.push(`${pct}% veg-friendly`);
  } else {
    reasons.push("Matches mixed diet preferences");
  }
  reasons.push(`${affordableDishes.length} dishes under ₹${avgBudgetCap} (min cap ₹${minBudgetCap})`);

  const matchedMoodLabels = Array.from(memberMoods)
    .filter((mood) => restaurant.moodTags.includes(mood))
    .map((m) => m.charAt(0).toUpperCase() + m.slice(1));
  if (matchedMoodLabels.length > 0) {
    reasons.push(`Matches ${matchedMoodLabels.join("/")} mood`);
  }

  return { score, reasons, matchedDishes };
}

// ---------------------------------------------------------------------------
// Real Fee-Split Economics: Solo vs Squad
// ---------------------------------------------------------------------------

export interface SoloVsSquadResult {
  soloTotal: number;
  squadShareOfFees: number;
  squadTotal: number;
  totalSaved: number;
}

export interface SquadSplitPayer {
  id: string;
  firstName: string;
  wing: string;
}

export interface SquadSplitCartLine {
  memberId: string;
  price: number;
  quantity: number;
}

export interface SquadSplitInput {
  payers: readonly SquadSplitPayer[];
  cartLines: readonly SquadSplitCartLine[];
  deliveryFee: number;
  platformFee: number;
  couponDiscount?: number;
  splitMode: "equal" | "itemized";
}

export interface SquadSplitMemberShare {
  payer: SquadSplitPayer;
  itemsTotal: number;
  feeShare: number;
  discountShare: number;
  amount: number;
}

export interface SquadSplitResult {
  itemTotal: number;
  deliveryFee: number;
  platformFee: number;
  totalFees: number;
  couponDiscount: number;
  orderTotal: number;
  shares: SquadSplitMemberShare[];
}

export function computeSquadSplit(input: SquadSplitInput): SquadSplitResult {
  const itemTotal = input.cartLines.reduce(
    (sum, line) => sum + Math.round(line.price * line.quantity),
    0
  );
  const deliveryFee = Math.max(0, Math.round(input.deliveryFee));
  const platformFee = Math.max(0, Math.round(input.platformFee));
  const totalFees = deliveryFee + platformFee;
  const couponDiscount = Math.max(
    0,
    Math.min(itemTotal + totalFees, Math.round(input.couponDiscount ?? 0))
  );
  const orderTotal = Math.max(0, itemTotal + totalFees - couponDiscount);
  const n = input.payers.length;

  if (n === 0) {
    return {
      itemTotal,
      deliveryFee,
      platformFee,
      totalFees,
      couponDiscount,
      orderTotal,
      shares: [],
    };
  }

  const baseFee = Math.floor(totalFees / n);
  const feeRem = totalFees - baseFee * n;
  const baseDisc = Math.floor(couponDiscount / n);
  const discRem = couponDiscount - baseDisc * n;

  const shares: SquadSplitMemberShare[] = input.payers.map((payer, idx) => {
    const itemsTotal = input.cartLines
      .filter((line) => line.memberId === payer.id)
      .reduce((sum, line) => sum + Math.round(line.price * line.quantity), 0);
    const feeShare = baseFee + (idx < feeRem ? 1 : 0);
    const discountShare = baseDisc + (idx < discRem ? 1 : 0);
    return {
      payer,
      itemsTotal,
      feeShare,
      discountShare,
      amount: 0,
    };
  });

  if (input.splitMode === "equal") {
    const baseTotal = Math.floor(orderTotal / n);
    const rem = orderTotal - baseTotal * n;
    for (let i = 0; i < n; i += 1) {
      shares[i].amount = baseTotal + (i < rem ? 1 : 0);
    }
  } else {
    for (let i = 0; i < n; i += 1) {
      shares[i].amount = Math.max(
        0,
        shares[i].itemsTotal + shares[i].feeShare - shares[i].discountShare
      );
    }
    let diff = orderTotal - shares.reduce((sum, s) => sum + s.amount, 0);
    let idx = 0;
    while (diff !== 0 && n > 0) {
      const target = shares[idx % n];
      if (diff > 0) {
        target.amount += 1;
        diff -= 1;
      } else if (target.amount > 0) {
        target.amount -= 1;
        diff += 1;
      } else {
        // Prevent infinite loop if all amounts are 0
        if (shares.every((s) => s.amount === 0)) break;
      }
      idx += 1;
    }
  }

  return {
    itemTotal,
    deliveryFee,
    platformFee,
    totalFees,
    couponDiscount,
    orderTotal,
    shares,
  };
}

export function calculateSoloVsSquad(
  itemTotal: number,
  deliveryFee: number,
  platformFee: number,
  memberCount: number
): SoloVsSquadResult {
  const safeMembers = Math.max(1, Math.floor(memberCount));
  const totalFees = Math.max(0, deliveryFee + platformFee);
  const squadShareOfFees = Math.round((totalFees / safeMembers) * 100) / 100;
  const soloTotal = itemTotal + totalFees;
  const squadTotal = Math.round((itemTotal + squadShareOfFees) * 100) / 100;
  const totalSaved = Math.round((soloTotal - squadTotal) * 100) / 100;

  return {
    soloTotal,
    squadShareOfFees,
    squadTotal,
    totalSaved,
  };
}

// ---------------------------------------------------------------------------
// Extras: Dues Ledger, Gate Runner, Weekly Budget Guardrail, Impact Receipt
// ---------------------------------------------------------------------------

export interface DuesEntry {
  id: string;
  fromFirstName: string;
  toFirstName: string;
  amount: number;
  reason: string;
  settled: boolean;
}

export const INITIAL_DUES_LEDGER: readonly DuesEntry[] = [
  {
    id: "due_1",
    fromFirstName: "Rohan",
    toFirstName: "Aarav",
    amount: 55,
    reason: "Example history (demo data)",
    settled: false,
  },
  {
    id: "due_2",
    fromFirstName: "Priya",
    toFirstName: "Aarav",
    amount: 42,
    reason: "Example history (demo data)",
    settled: false,
  },
] as const;

export function addDuesEntry(
  ledger: readonly DuesEntry[],
  entry: Omit<DuesEntry, "id" | "settled">
): DuesEntry[] {
  return [
    {
      ...entry,
      id: `due_${Date.now().toString(36)}`,
      settled: false,
    },
    ...ledger,
  ];
}

export function settleDuesEntry(ledger: readonly DuesEntry[], dueId: string): DuesEntry[] {
  return ledger.map((item) => (item.id === dueId ? { ...item, settled: true } : item));
}

export interface GateRunnerAssignment {
  collectorId?: string;
  collectorFirstName: string;
  collectorWing: string;
  handoverCode: string;
}

export function assignGateRunner(
  joinedMembers: readonly (Pick<MemberPreferences, "firstName" | "wing"> & { id?: string })[],
  rotationIndex = 0
): GateRunnerAssignment {
  if (joinedMembers.length === 0) {
    return {
      collectorId: undefined,
      collectorFirstName: "Aarav",
      collectorWing: "Hostel H4 - Wing B",
      handoverCode: "4829",
    };
  }
  const index = Math.abs(rotationIndex) % joinedMembers.length;
  const chosen = joinedMembers[index];
  const codeNum = 1000 + ((index * 173 + chosen.firstName.length * 97) % 9000);
  return {
    collectorId: chosen.id,
    collectorFirstName: chosen.firstName,
    collectorWing: chosen.wing,
    handoverCode: String(codeNum),
  };
}

export const MONTHLY_STUDENT_ALLOWANCE = 3500;
export const WEEKLY_STUDENT_ALLOWANCE = 875;

export interface WeeklyBudgetStatus {
  weeklyLimit: number;
  spent: number;
  projectedTotal: number;
  remaining: number;
  isOverBudget: boolean;
  warningLevel: "ok" | "warning" | "exceeded";
  message: string;
}

export function getWeeklyBudgetStatus(
  weeklySpent: number,
  pendingOrderShare = 0
): WeeklyBudgetStatus {
  const projectedTotal = weeklySpent + pendingOrderShare;
  const remaining = Math.max(0, WEEKLY_STUDENT_ALLOWANCE - projectedTotal);
  const isOverBudget = projectedTotal > WEEKLY_STUDENT_ALLOWANCE;
  const warningLevel: WeeklyBudgetStatus["warningLevel"] = isOverBudget
    ? "exceeded"
    : projectedTotal >= WEEKLY_STUDENT_ALLOWANCE * 0.8
      ? "warning"
      : "ok";

  const message =
    warningLevel === "exceeded"
      ? `Over ₹${WEEKLY_STUDENT_ALLOWANCE}/wk guardrail by ₹${projectedTotal - WEEKLY_STUDENT_ALLOWANCE}`
      : warningLevel === "warning"
        ? `₹${remaining} left in this week's ₹${WEEKLY_STUDENT_ALLOWANCE} student allowance`
        : `On track — ₹${remaining} remaining of ₹${WEEKLY_STUDENT_ALLOWANCE}/wk`;

  return {
    weeklyLimit: WEEKLY_STUDENT_ALLOWANCE,
    spent: weeklySpent,
    projectedTotal,
    remaining,
    isOverBudget,
    warningLevel,
    message,
  };
}

export interface ImpactReceipt {
  ordersBatched: number;
  deliveriesSaved: number;
  rupeesSaved: number;
  riderMinutesSaved: number;
}

/** Assumed rider minutes saved per batched delivery; not measured data. */
export const RIDER_MIN_PER_DELIVERY = 8 as const;

export function calculateImpactReceipt(params: {
  ordersBatched: number;
  rupeesSaved: number;
  minsSavedPerOrder?: number;
}): ImpactReceipt {
  const ordersBatched = Math.max(1, Math.floor(params.ordersBatched));
  const deliveriesSaved = Math.max(0, ordersBatched - 1);
  const minsSavedPerOrder = params.minsSavedPerOrder ?? RIDER_MIN_PER_DELIVERY;
  return {
    ordersBatched,
    deliveriesSaved,
    rupeesSaved: Math.round(params.rupeesSaved * 100) / 100,
    riderMinutesSaved: deliveriesSaved * minsSavedPerOrder,
  };
}

// ---------------------------------------------------------------------------
// Internal Mock State & 400–800 ms Latency Simulator
// ---------------------------------------------------------------------------

const orderPaymentMap = new Map<string, MemberPaymentRecord[]>();

const recentOrdersHistory: FoodOrderSummary[] = [
  {
    orderId: "ord_prev_401",
    restaurantName: "Sharma Ji Paratha & Thali House",
    status: "DELIVERED",
    toPay: 318,
    itemCount: 3,
    placedAt: "Yesterday, 9:45 PM",
  },
];
let sequenceCounter = 1;

function nextId(prefix: string): string {
  sequenceCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${sequenceCounter}`;
}

async function simulateMcpCall<TReq, TRes>(
  toolName: SwiggyFoodMcpToolName,
  requestPayload: TReq,
  buildResponse: () => SwiggyMcpResponse<TRes>,
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<TDataOrRes<TRes>, TReq>> {
  const logId = nextId("mcp_log");
  const startedAt = Date.now();
  const pendingEntry: SwiggyMcpLogEntry<TReq, SwiggyMcpResponse<TRes>> = {
    id: logId,
    timestamp: new Date().toISOString(),
    endpoint: SWIGGY_FOOD_MCP_ENDPOINT,
    label: MCP_SIMULATION_LABEL,
    toolName,
    status: "pending",
    durationMs: 0,
    requestPayload,
    responsePayload: null,
  };
  onLog?.(pendingEntry);

  const latencyMs = 400 + Math.floor(Math.random() * 401);
  await new Promise<void>((resolve) => setTimeout(resolve, latencyMs));

  const response = buildResponse();
  const durationMs = Math.max(400, Date.now() - startedAt);
  const completedEntry: SwiggyMcpLogEntry<TReq, SwiggyMcpResponse<TRes>> = {
    ...pendingEntry,
    status: response.success ? "success" : "error",
    durationMs,
    responsePayload: response,
  };
  onLog?.(completedEntry);

  return { response, log: completedEntry };
}

type TDataOrRes<T> = T;

function findMenuItem(restaurantId: string, menuItemId: string): MenuItem | undefined {
  const categories = CAMPUS_MENUS[restaurantId] ?? [];
  for (const category of categories) {
    const found = category.items.find((item) => item.menu_item_id === menuItemId);
    if (found) return found;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// 9 Official Swiggy Food MCP Tools (Async, 400–800 ms simulated latency)
// ---------------------------------------------------------------------------

export async function search_restaurants(
  params: SearchRestaurantsParams = {},
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<SearchRestaurantsData, SearchRestaurantsParams>> {
  const addressId = params.addressId ?? VERIFIED_GATE_ADDRESSES[0].addressId;
  const query = params.query?.trim().toLowerCase() ?? "";

  const requestPayload: SearchRestaurantsParams = {
    addressId,
    ...(params.query !== undefined ? { query: params.query } : {}),
    ...(params.latitude !== undefined ? { latitude: params.latitude } : {}),
    ...(params.longitude !== undefined ? { longitude: params.longitude } : {}),
  };

  return simulateMcpCall(
    "search_restaurants",
    requestPayload,
    () => {
      const restaurants = CAMPUS_RESTAURANTS.filter((r) => {
        if (!query) return true;
        return (
          r.name.toLowerCase().includes(query) ||
          r.cuisines.some((c) => c.toLowerCase().includes(query)) ||
          r.areaName.toLowerCase().includes(query)
        );
      });
      return {
        success: true,
        structuredContent: { addressId, restaurants },
      };
    },
    onLog
  );
}

export async function search_menu(
  params: SearchMenuParams,
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<SearchMenuData, SearchMenuParams>> {
  const query = params.query?.trim().toLowerCase() ?? "";
  const requestPayload: SearchMenuParams = {
    restaurantId: params.restaurantId,
    addressId: params.addressId ?? VERIFIED_GATE_ADDRESSES[0].addressId,
    ...(params.query !== undefined ? { query: params.query } : {}),
  };

  return simulateMcpCall(
    "search_menu",
    requestPayload,
    () => {
      const restaurant = CAMPUS_RESTAURANTS.find((r) => r.id === params.restaurantId);
      const categories = CAMPUS_MENUS[params.restaurantId] ?? [];
      if (!restaurant) {
        return {
          success: false,
          structuredContent: {
            restaurantId: params.restaurantId,
            restaurantName: "",
            categories: [],
            items: [],
          },
          error: {
            code: "RESTAURANT_NOT_FOUND",
            message: `Restaurant "${params.restaurantId}" not found.`,
          },
        };
      }

      const filteredCategories = query
        ? categories
            .map((cat) => ({
              ...cat,
              items: cat.items.filter(
                (item) =>
                  item.name.toLowerCase().includes(query) ||
                  item.description.toLowerCase().includes(query)
              ),
            }))
            .filter((cat) => cat.items.length > 0)
        : categories;

      const items = filteredCategories.reduce<MenuItem[]>(
        (acc, c) => [...acc, ...c.items],
        []
      );
      return {
        success: true,
        structuredContent: {
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          categories: filteredCategories,
          items,
        },
      };
    },
    onLog
  );
}

export async function get_addresses(
  params: GetAddressesParams = {},
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<GetAddressesData, GetAddressesParams>> {
  const requestPayload: GetAddressesParams = {
    ...(params.livingSetup !== undefined ? { livingSetup: params.livingSetup } : {}),
  };

  return simulateMcpCall(
    "get_addresses",
    requestPayload,
    () => {
      const addresses = params.livingSetup
        ? VERIFIED_GATE_ADDRESSES.filter((a) => a.setup === params.livingSetup)
        : [...VERIFIED_GATE_ADDRESSES];
      return {
        success: true,
        structuredContent: { addresses },
      };
    },
    onLog
  );
}

export async function get_food_cart(
  params: GetFoodCartParams = {},
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<FoodCartData, GetFoodCartParams> & { cart: FoodCartData | null }> {
  const addressId = params.addressId ?? VERIFIED_GATE_ADDRESSES[0].addressId;
  const currentCart = params.currentCart ?? null;
  const result = await simulateMcpCall(
    "get_food_cart",
    { addressId },
    () => ({
      success: true,
      structuredContent: currentCart ?? {
        cartId: "cart_empty",
        addressId,
        restaurantId: "",
        restaurantName: "",
        items: [],
        billDetails: {
          itemTotal: 0,
          deliveryFee: 0,
          platformFee: 0,
          taxes: 0,
          couponDiscount: 0,
          toPay: 0,
        },
      },
    }),
    onLog
  );
  return { ...result, cart: currentCart };
}

export async function update_food_cart(
  params: UpdateFoodCartParams,
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<FoodCartData, UpdateFoodCartParams> & { cart: FoodCartData | null }> {
  const addressId = params.addressId ?? VERIFIED_GATE_ADDRESS_ID(params.addressId);
  const previousCart = params.currentCart ?? null;
  const requestPayload: UpdateFoodCartParams = {
    addressId,
    restaurantId: params.restaurantId,
    restaurantName: params.restaurantName,
    cartItems: params.cartItems,
  };

  let nextCart: FoodCartData | null = previousCart;

  const result = await simulateMcpCall(
    "update_food_cart",
    requestPayload,
    () => {
      const restaurant = CAMPUS_RESTAURANTS.find((r) => r.id === params.restaurantId);
      if (!restaurant) {
        return {
          success: false,
          structuredContent: {
            cartId: "",
            addressId,
            restaurantId: params.restaurantId,
            restaurantName: params.restaurantName,
            items: [],
            billDetails: {
              itemTotal: 0,
              deliveryFee: 0,
              platformFee: 0,
              taxes: 0,
              couponDiscount: 0,
              toPay: 0,
            },
          },
          error: {
            code: "RESTAURANT_NOT_FOUND",
            message: `Restaurant "${params.restaurantId}" does not exist.`,
          },
        };
      }

      const items: CartLineItem[] = [];
      for (const cartItem of params.cartItems) {
        if (cartItem.quantity <= 0) continue;
        const menuItem = findMenuItem(params.restaurantId, cartItem.menu_item_id);
        if (!menuItem) {
          return {
            success: false,
            structuredContent: {
              cartId: "",
              addressId,
              restaurantId: params.restaurantId,
              restaurantName: restaurant.name,
              items: [],
              billDetails: {
                itemTotal: 0,
                deliveryFee: 0,
                platformFee: 0,
                taxes: 0,
                couponDiscount: 0,
                toPay: 0,
              },
            },
            error: {
              code: "INVALID_MENU_ITEM",
              message: `Menu item "${cartItem.menu_item_id}" not found.`,
            },
          };
        }
        items.push({
          menu_item_id: menuItem.menu_item_id,
          name: menuItem.name,
          quantity: cartItem.quantity,
          unitPrice: menuItem.price,
          lineTotal: menuItem.price * cartItem.quantity,
        });
      }

      const itemTotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
      const deliveryFee = items.length > 0 ? 40 : 0;
      const platformFee = items.length > 0 ? 18 : 0;
      const taxes = Math.round(itemTotal * 0.05);
      const billDetails: BillDetails = {
        itemTotal,
        deliveryFee,
        platformFee,
        taxes,
        couponDiscount: 0,
        toPay: itemTotal + deliveryFee + platformFee + taxes,
      };

      const cartData: FoodCartData = {
        cartId:
          previousCart?.restaurantId === restaurant.id ? previousCart.cartId : nextId("cart"),
        addressId,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        items,
        billDetails,
      };
      nextCart = items.length > 0 ? cartData : null;

      return { success: true, structuredContent: cartData };
    },
    onLog
  );

  return { ...result, cart: nextCart };
}

function VERIFIED_GATE_ADDRESS_ID(addressId?: string): string {
  return addressId ?? VERIFIED_GATE_ADDRESSES[0].addressId;
}

export async function fetch_food_coupons(
  params: FetchFoodCouponsParams,
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<FetchFoodCouponsData, FetchFoodCouponsParams>> {
  const requestPayload: FetchFoodCouponsParams = {
    restaurantId: params.restaurantId,
    itemTotal: params.itemTotal,
    ...(params.cartId !== undefined ? { cartId: params.cartId } : {}),
  };

  return simulateMcpCall(
    "fetch_food_coupons",
    requestPayload,
    () => ({
      success: true,
      structuredContent: {
        restaurantId: params.restaurantId,
        coupons: [
          {
            code: "CAMPUS40",
            title: "₹40 off on orders above ₹299",
            discountAmount: 40,
            minOrderValue: 299,
            eligible: params.itemTotal >= 299,
          },
          {
            code: "SWIGGYIT",
            title: "₹20 off on orders above ₹179",
            discountAmount: 20,
            minOrderValue: 179,
            eligible: params.itemTotal >= 179,
          },
        ],
      },
    }),
    onLog
  );
}

export async function apply_food_coupon(
  params: ApplyFoodCouponParams,
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<ApplyFoodCouponData, ApplyFoodCouponParams> & { cart: FoodCartData | null }> {
  const currentCart = params.currentCart ?? null;
  const code = params.couponCode.trim().toUpperCase();
  const requestPayload: ApplyFoodCouponParams = {
    couponCode: code,
    ...(params.cartId !== undefined ? { cartId: params.cartId } : {}),
    ...(params.addressId !== undefined ? { addressId: params.addressId } : {}),
  };

  let nextCartSnapshot: FoodCartData | null = currentCart;

  const result = await simulateMcpCall<ApplyFoodCouponParams, ApplyFoodCouponData>(
    "apply_food_coupon",
    requestPayload,
    () => {
      if (!currentCart || currentCart.items.length === 0) {
        return {
          success: false,
          structuredContent: {
            applied: false,
            couponCode: code,
            discountAmount: 0,
            cart: null,
          },
          error: {
            code: "EMPTY_CART",
            message: "Cannot apply coupon to an empty cart.",
          },
        };
      }

      const couponRules: Record<string, { minOrderValue: number; discountAmount: number }> = {
        CAMPUS40: { minOrderValue: 299, discountAmount: 40 },
        SWIGGYIT: { minOrderValue: 179, discountAmount: 20 },
      };
      const rule = couponRules[code];
      if (!rule) {
        return {
          success: false,
          structuredContent: {
            applied: false,
            couponCode: code,
            discountAmount: 0,
            cart: currentCart,
          },
          error: {
            code: "INVALID_COUPON",
            message: `Coupon ${code} is not valid for this restaurant.`,
          },
        };
      }

      if (currentCart.billDetails.itemTotal < rule.minOrderValue) {
        return {
          success: false,
          structuredContent: {
            applied: false,
            couponCode: code,
            discountAmount: 0,
            cart: currentCart,
          },
          error: {
            code: "MIN_ORDER_NOT_MET",
            message: `Add ₹${rule.minOrderValue - currentCart.billDetails.itemTotal} more to unlock ${code}.`,
          },
        };
      }

      const updatedCart: FoodCartData = {
        ...currentCart,
        billDetails: {
          ...currentCart.billDetails,
          couponDiscount: rule.discountAmount,
          toPay: Math.max(
            0,
            currentCart.billDetails.itemTotal +
              currentCart.billDetails.deliveryFee +
              currentCart.billDetails.platformFee +
              currentCart.billDetails.taxes -
              rule.discountAmount
          ),
        },
      };
      nextCartSnapshot = updatedCart;

      return {
        success: true,
        structuredContent: {
          applied: true,
          couponCode: code,
          discountAmount: rule.discountAmount,
          cart: updatedCart,
        },
      };
    },
    onLog
  );

  return { ...result, cart: nextCartSnapshot };
}

export async function place_food_order(
  params: PlaceFoodOrderParams,
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<PlaceFoodOrderData, PlaceFoodOrderParams>> {
  const currentCart = params.currentCart ?? null;
  const requestPayload: PlaceFoodOrderParams = {
    addressId: params.addressId,
    paymentMethod: params.paymentMethod,
    confirmedByHost: params.confirmedByHost,
    ...(params.totalAmount !== undefined ? { totalAmount: params.totalAmount } : {}),
    ...(params.memberShares !== undefined ? { memberShares: params.memberShares } : {}),
    ...(params.upiHandle !== undefined ? { upiHandle: params.upiHandle } : {}),
    ...(params.note !== undefined ? { note: params.note } : {}),
  };

  return simulateMcpCall<PlaceFoodOrderParams, PlaceFoodOrderData>(
    "place_food_order",
    requestPayload,
    () => {
      if (!params.confirmedByHost) {
        return {
          success: false,
          structuredContent: {
            orderId: "",
            cartId: currentCart?.cartId ?? "",
            addressId: params.addressId,
            paymentMethod: params.paymentMethod,
            status: "PENDING_PAYMENT",
            estimatedDelivery: "",
            billDetails: currentCart?.billDetails ?? {
              itemTotal: 0,
              deliveryFee: 0,
              platformFee: 0,
              taxes: 0,
              couponDiscount: 0,
              toPay: 0,
            },
          },
          error: {
            code: "CONFIRMATION_REQUIRED",
            message: "Explicit host confirmation (confirmedByHost: true) is required before placing order.",
          },
        };
      }

      if (!currentCart || currentCart.items.length === 0) {
        return {
          success: false,
          structuredContent: {
            orderId: "",
            cartId: "",
            addressId: params.addressId,
            paymentMethod: params.paymentMethod,
            status: "PENDING_PAYMENT",
            estimatedDelivery: "",
            billDetails: {
              itemTotal: 0,
              deliveryFee: 0,
              platformFee: 0,
              taxes: 0,
              couponDiscount: 0,
              toPay: 0,
            },
          },
          error: {
            code: "EMPTY_CART",
            message: "Active food cart is empty. Call update_food_cart first.",
          },
        };
      }

      if (params.simulateTimeout) {
        const timeoutOrderId = nextId("ord");
        const cartSnap = currentCart;
        const orderExists = params.timeoutOrderExists ?? true;
        if (cartSnap && orderExists) {
          const payableAmount = params.totalAmount ?? cartSnap.billDetails.toPay;
          const paymentRecords: MemberPaymentRecord[] =
            params.memberShares && params.memberShares.length > 0
              ? params.memberShares.map((m) => ({
                  memberId: m.memberId,
                  firstName: m.firstName,
                  wing: m.wing,
                  amount: m.amount,
                  status: params.paymentMethod === "UPI" ? "PENDING_PAYMENT" : "PAID",
                }))
              : computeSplit({
                  items: [],
                  payers: DEFAULT_SQUAD_MEMBERS,
                  deliveryFee: payableAmount,
                  platformFee: 0,
                  mode: "equal",
                }).shares.map((s) => ({
                  memberId: s.payer.id,
                  firstName: s.payer.firstName,
                  wing: s.payer.wing,
                  amount: s.amount,
                  status: params.paymentMethod === "UPI" ? "PENDING_PAYMENT" : "PAID",
                }));
          orderPaymentMap.set(timeoutOrderId, paymentRecords);
          recentOrdersHistory.unshift({
            orderId: timeoutOrderId,
            restaurantName: cartSnap.restaurantName,
            status: "PENDING_PAYMENT",
            toPay: payableAmount,
            itemCount: cartSnap.items.reduce((sum, i) => sum + i.quantity, 0),
            placedAt: "Just now",
          });
        }
        return {
          success: false,
          structuredContent: {
            orderId: "",
            cartId: cartSnap?.cartId ?? "",
            addressId: params.addressId,
            paymentMethod: params.paymentMethod,
            status: "PENDING_PAYMENT",
            estimatedDelivery: "",
            billDetails: cartSnap?.billDetails ?? {
              itemTotal: 0,
              deliveryFee: 0,
              platformFee: 0,
              taxes: 0,
              couponDiscount: 0,
              toPay: 0,
            },
          },
          error: {
            code: "GATEWAY_TIMEOUT",
            message:
              "place_food_order timed out. Do NOT retry place_food_order; call get_food_orders with activeOnly=true.",
          },
        };
      }

      const orderId = nextId("ord");
      const cartSnapshot = currentCart;
      const restaurant = CAMPUS_RESTAURANTS.find((r) => r.id === cartSnapshot.restaurantId);
      const payableAmount = params.totalAmount ?? cartSnapshot.billDetails.toPay;
      const upiHandle = params.upiHandle?.trim() || "host@upi";
      const upiIntentUrl =
        params.paymentMethod === "UPI"
          ? `upi://pay?pa=${encodeURIComponent(upiHandle)}&pn=HostelSquad&am=${payableAmount}&cu=INR&tn=${encodeURIComponent(`Order ${orderId}`)}`
          : undefined;
      const paasId =
        params.paymentMethod === "UPI" ? `paas_${orderId.replace(/^ord_/, "")}` : undefined;
      const transactionId =
        params.paymentMethod === "UPI"
          ? `TXN${orderId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase()}`
          : undefined;
      const paymentExpiresAt =
        params.paymentMethod === "UPI"
          ? new Date(Date.now() + 15 * 60_000).toISOString()
          : undefined;

      recentOrdersHistory.unshift({
        orderId,
        restaurantName: restaurant?.name ?? cartSnapshot.restaurantName,
        status: params.paymentMethod === "UPI" ? "PENDING_PAYMENT" : "CONFIRMED",
        toPay: payableAmount,
        itemCount: cartSnapshot.items.reduce((sum, i) => sum + i.quantity, 0),
        placedAt: "Just now",
      });

      const paymentRecords: MemberPaymentRecord[] =
        params.memberShares && params.memberShares.length > 0
          ? params.memberShares.map((m) => ({
              memberId: m.memberId,
              firstName: m.firstName,
              wing: m.wing,
              amount: m.amount,
              status: params.paymentMethod === "UPI" ? "PENDING_PAYMENT" : "PAID",
            }))
          : computeSplit({
              items: [],
              payers: DEFAULT_SQUAD_MEMBERS,
              deliveryFee: payableAmount,
              platformFee: 0,
              mode: "equal",
            }).shares.map((s) => ({
              memberId: s.payer.id,
              firstName: s.payer.firstName,
              wing: s.payer.wing,
              amount: s.amount,
              status: params.paymentMethod === "UPI" ? "PENDING_PAYMENT" : "PAID",
            }));

      orderPaymentMap.set(orderId, paymentRecords);

      return {
        success: true,
        structuredContent: {
          orderId,
          cartId: cartSnapshot.cartId,
          addressId: params.addressId,
          paymentMethod: params.paymentMethod,
          status: params.paymentMethod === "UPI" ? "PENDING_PAYMENT" : "CONFIRMED",
          ...(paasId ? { paasId } : {}),
          ...(transactionId ? { transactionId } : {}),
          ...(upiIntentUrl ? { upiIntentUrl, upiQrString: upiIntentUrl } : {}),
          ...(params.paymentMethod === "UPI"
            ? { pollingIntervalInMs: 5000, maxTimeToPollForInMs: 300000 }
            : {}),
          ...(paymentExpiresAt ? { paymentExpiresAt } : {}),
          estimatedDelivery: restaurant?.sla.slaString ?? "20-25 MINS",
          billDetails: cartSnapshot.billDetails,
        },
      };
    },
    onLog
  );
}

export async function check_payment_status(
  params: CheckPaymentStatusParams,
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<CheckPaymentStatusData, CheckPaymentStatusParams>> {
  const requestPayload: CheckPaymentStatusParams = {
    orderId: params.orderId,
    ...(params.memberId !== undefined ? { memberId: params.memberId } : {}),
    ...(params.nextStatus !== undefined ? { nextStatus: params.nextStatus } : {}),
  };

  return simulateMcpCall(
    "check_payment_status",
    requestPayload,
    () => {
      const existing =
        orderPaymentMap.get(params.orderId) ??
        DEFAULT_SQUAD_MEMBERS.map((m) => ({
          memberId: m.id,
          firstName: m.firstName,
          wing: m.wing,
          amount: 120,
          status: "PENDING_PAYMENT" as OrderPaymentStatus,
        }));

      const targetStatus: OrderPaymentStatus = params.nextStatus ?? "PAID";
      const updated = params.memberId
        ? existing.map((m) =>
            m.memberId === params.memberId ? { ...m, status: targetStatus } : m
          )
        : existing;

      orderPaymentMap.set(params.orderId, updated);
      const overallStatus: OrderPaymentStatus = updated.every((m) => m.status === "PAID")
        ? "PAID"
        : updated.some((m) => m.status === "EXPIRED")
          ? "EXPIRED"
          : updated.some((m) => m.status === "FAILED")
            ? "FAILED"
            : "PENDING_PAYMENT";

      return {
        success: true,
        structuredContent: {
          orderId: params.orderId,
          overallStatus,
          members: updated,
        },
      };
    },
    onLog
  );
}

const lastTrackPollAt = new Map<string, number>();
const orderCreatedAtMap = new Map<string, number>();
const orderFastForwardSteps = new Map<string, number>();
const TRACKING_STAGES: readonly DeliveryTrackingStage[] = [
  "CONFIRMED",
  "PREPARING",
  "ON_THE_WAY",
  "ARRIVING_AT_GATE",
  "READY_FOR_PICKUP",
  "COLLECTED",
] as const;
const STAGE_DURATION_MS = 12_000;
const STAGE_ETAS = [22, 16, 9, 3, 0, 0] as const;

function buildTrackSnapshot(orderId: string): TrackFoodOrderData {
  const now = Date.now();
  if (!orderCreatedAtMap.has(orderId)) {
    orderCreatedAtMap.set(orderId, now);
  }
  const createdAt = orderCreatedAtMap.get(orderId) ?? now;
  const elapsedSteps = Math.floor(Math.max(0, now - createdAt) / STAGE_DURATION_MS);
  const fastForward = orderFastForwardSteps.get(orderId) ?? 0;
  const idx = Math.min(TRACKING_STAGES.length - 1, elapsedSteps + fastForward);
  const orderSummary = recentOrdersHistory.find((o) => o.orderId === orderId);
  return {
    orderId,
    restaurantName: orderSummary?.restaurantName ?? CAMPUS_RESTAURANTS[0].name,
    stage: TRACKING_STAGES[idx],
    etaMinutes: STAGE_ETAS[idx],
    dropZoneLabel: VERIFIED_GATE_ADDRESSES[0].label,
    trackUrl: `https://www.swiggy.com/track/${encodeURIComponent(orderId)}`,
  };
}

export function advanceMockOrderStage(orderId: string): TrackFoodOrderData {
  const current = orderFastForwardSteps.get(orderId) ?? 0;
  orderFastForwardSteps.set(orderId, current + 1);
  return buildTrackSnapshot(orderId);
}

export function resetMockOrderStage(orderId: string): TrackFoodOrderData {
  orderCreatedAtMap.set(orderId, Date.now());
  orderFastForwardSteps.set(orderId, 0);
  return buildTrackSnapshot(orderId);
}

export async function track_food_order(
  params: TrackFoodOrderParams,
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<TrackFoodOrderData, TrackFoodOrderParams>> {
  return simulateMcpCall(
    "track_food_order",
    { orderId: params.orderId },
    () => {
      const now = Date.now();
      const prev = lastTrackPollAt.get(params.orderId) ?? 0;
      const snapshot = buildTrackSnapshot(params.orderId);
      if (now - prev < POLL_MS) {
        return {
          success: false,
          structuredContent: snapshot,
          error: {
            code: "POLL_TOO_FAST",
            message: "track_food_order polling must not be faster than once every 10 seconds.",
          },
        };
      }
      lastTrackPollAt.set(params.orderId, now);
      return {
        success: true,
        structuredContent: snapshot,
      };
    },
    onLog
  );
}

export async function get_food_orders(
  params: GetFoodOrdersParams,
  onLog?: McpLogListener
): Promise<SwiggyMcpCallResult<GetFoodOrdersData, GetFoodOrdersParams>> {
  const activeOnly = Boolean(params.activeOnly);
  const orderCount = params.orderCount ?? 5;
  const requestPayload: GetFoodOrdersParams = {
    addressId: params.addressId,
    ...(params.activeOnly !== undefined ? { activeOnly: params.activeOnly } : {}),
    ...(params.orderCount !== undefined ? { orderCount: params.orderCount } : {}),
  };
  return simulateMcpCall(
    "get_food_orders",
    requestPayload,
    () => {
      const filtered = activeOnly
        ? recentOrdersHistory.filter((o) => o.status !== "DELIVERED")
        : recentOrdersHistory;
      return {
        success: true,
        structuredContent: {
          orders: filtered.slice(0, orderCount),
        },
      };
    },
    onLog
  );
}
