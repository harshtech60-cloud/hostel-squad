"use client";

import type {
  BlendScoreResult,
  FoodCoupon,
  MemberPreferences,
  MenuItem,
  SwiggyMenuCategory,
  SwiggyRestaurant,
} from "@/lib/swiggyMcpMock";

export interface SharedCartEntry {
  menu_item_id: string;
  name: string;
  price: number;
  quantity: number;
  memberId: string;
  memberName: string;
}

interface Step2GroupCartProps {
  selectedRestaurant: SwiggyRestaurant;
  currentBlend: BlendScoreResult;
  members: MemberPreferences[];
  activeMemberId: string;
  onSelectActiveMember: (memberId: string) => void;
  menuQuery: string;
  onSearchMenu: (query: string) => void;
  menuCategories: SwiggyMenuCategory[];
  sharedCart: SharedCartEntry[];
  itemTotal: number;
  coupons: FoodCoupon[];
  appliedCouponCode: string | null;
  onApplyCoupon: (code: string) => void;
  onRefreshCart: () => void;
  onAddDish: (item: MenuItem) => void;
  onChangeQuantity: (menuItemId: string, memberId: string, delta: number) => void;
}

export function Step2GroupCart({
  selectedRestaurant,
  currentBlend,
  members,
  activeMemberId,
  onSelectActiveMember,
  menuQuery,
  onSearchMenu,
  menuCategories,
  sharedCart,
  itemTotal,
  coupons,
  appliedCouponCode,
  onApplyCoupon,
  onRefreshCart,
  onAddDish,
  onChangeQuantity,
}: Step2GroupCartProps) {
  const activeName = members.find((m) => m.id === activeMemberId)?.firstName ?? "Member";

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-orange-200 bg-orange-50/50 p-4 space-y-3 text-zinc-900">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase text-[#9A3412]">
              {selectedRestaurant.name}
            </span>
            <p className="text-xs text-zinc-700 mt-0.5">
              {currentBlend.score}% Blend Score • {selectedRestaurant.sla.slaString}
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshCart}
            className="min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
          >
            Sync Cart
          </button>
        </div>

        {/* Friend Switcher */}
        <div className="flex flex-wrap gap-2">
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectActiveMember(m.id)}
              className={`min-h-[44px] min-w-[44px] rounded-xl px-3.5 text-xs font-bold border cursor-pointer transition-colors ${
                activeMemberId === m.id
                  ? "bg-[#C2410C] text-white border-[#C2410C]"
                  : "bg-white text-zinc-800 border-zinc-200 hover:border-orange-300"
              }`}
            >
              {m.firstName}
            </button>
          ))}
        </div>

        {/* Menu Search */}
        <div className="flex gap-2">
          <input
            type="text"
            value={menuQuery}
            onChange={(e) => onSearchMenu(e.target.value)}
            placeholder="Search menu (e.g. maggi, dosa, chai)..."
            aria-label="Search restaurant menu"
            className="flex-1 min-h-[44px] rounded-xl border border-zinc-300 bg-white px-3 text-xs text-zinc-900 focus:border-[#FC8019] focus:outline-none"
          />
        </div>
      </section>

      {/* Menu Grid + Shared Cart Stacked Symmetrically */}
      <div className="flex flex-col gap-4">
        <section className="space-y-3">
        {menuCategories.map((category) => (
          <div key={category.categoryId} className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-600">
              {category.name}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {category.items.map((item) => {
                const isBlendMatch = currentBlend.matchedDishes.some(
                  (d) => d.menu_item_id === item.menu_item_id
                );
                return (
                  <div
                    key={item.menu_item_id}
                    className="rounded-xl border border-zinc-200 bg-white text-zinc-900 p-3 flex items-center justify-between gap-2.5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-14 w-14 rounded-xl object-cover shrink-0 border border-orange-100"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-xs font-bold ${
                            item.isVeg ? "text-emerald-700" : "text-red-700"
                          }`}
                        >
                          ●
                        </span>
                        <span className="text-xs font-bold text-zinc-900 truncate">
                          {item.name}
                        </span>
                        {isBlendMatch && (
                          <span className="rounded-full bg-orange-100 border border-orange-300 px-2 py-0.5 text-xs font-bold text-[#9A3412]">
                            Blend Match
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-600 line-clamp-2 mt-0.5">
                        {item.description}
                      </p>
                      <p className="text-xs font-extrabold text-zinc-900 mt-1">₹{item.price}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddDish(item)}
                      className="min-h-[44px] min-w-[44px] rounded-lg border border-[#C2410C] bg-orange-50 px-3 text-xs font-bold text-[#9A3412] hover:bg-[#C2410C] hover:text-white cursor-pointer shrink-0 transition-colors"
                    >
                      + {activeName}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* Shared Cart + Coupons */}
      <section className="rounded-2xl border border-zinc-200 bg-zinc-50 text-zinc-900 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-zinc-900">Shared Squad Cart</h4>
          <span className="text-xs font-extrabold text-[#9A3412]">Item Total: ₹{itemTotal}</span>
        </div>

        {sharedCart.length === 0 ? (
          <p className="text-xs text-zinc-600">
            Add dishes above to populate the squad cart and check coupons.
          </p>
        ) : (
          <div className="space-y-2">
            {sharedCart.map((entry) => (
              <div
                key={`${entry.menu_item_id}-${entry.memberId}`}
                className="rounded-xl bg-white border border-zinc-200 px-3 py-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-zinc-900">
                    {entry.name}{" "}
                    <span className="rounded-full bg-orange-100 border border-orange-200 px-2 py-0.5 text-xs text-[#9A3412]">
                      {entry.memberName}
                    </span>
                  </p>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    ₹{entry.price} × {entry.quantity} = ₹{entry.price * entry.quantity}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(entry.menu_item_id, entry.memberId, -1)}
                    aria-label={`Remove one ${entry.name}`}
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-zinc-300 bg-zinc-50 text-sm font-bold text-zinc-800 hover:bg-zinc-100 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold w-5 text-center">{entry.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(entry.menu_item_id, entry.memberId, 1)}
                    aria-label={`Add one ${entry.name}`}
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-[#C2410C] bg-orange-50 text-sm font-bold text-[#9A3412] hover:bg-orange-100 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {coupons.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {coupons.map((coupon) => {
              const isApplied = appliedCouponCode === coupon.code;
              return (
                <button
                  key={coupon.code}
                  type="button"
                  disabled={!coupon.eligible || isApplied}
                  onClick={() => onApplyCoupon(coupon.code)}
                  className={`min-h-[44px] rounded-lg border px-3 py-1 text-xs font-bold transition-colors ${
                    isApplied
                      ? "bg-emerald-700 border-emerald-700 text-white"
                      : coupon.eligible
                        ? "bg-emerald-100 border-emerald-300 text-emerald-900 hover:bg-emerald-200 cursor-pointer"
                        : "bg-zinc-100 border-zinc-200 text-zinc-600 opacity-75 cursor-not-allowed"
                  }`}
                >
                  {coupon.code}:{" "}
                  {isApplied
                    ? `Applied (-₹${coupon.discountAmount})`
                    : coupon.eligible
                      ? `Apply (-₹${coupon.discountAmount})`
                      : `Min ₹${coupon.minOrderValue}`}
                </button>
              );
            })}
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
