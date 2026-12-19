"use client";

import Link from "next/link";
import { SquadQrCode } from "@/components/SquadQrCode";
import {
  VERIFIED_GATE_ADDRESSES,
  type BlendScoreResult,
  type DietPreference,
  type LivingSetup,
  type MemberPreferences,
  type MoodTag,
  type SwiggyRestaurant,
  type VerifiedAddress,
} from "@/lib/swiggyMcpMock";

const DIET_OPTIONS: readonly { id: DietPreference; label: string }[] = [
  { id: "veg", label: "Veg" },
  { id: "non-veg", label: "Non-Veg" },
  { id: "any", label: "Any" },
] as const;

const MOOD_OPTIONS: readonly { id: MoodTag; label: string }[] = [
  { id: "spicy", label: "Spicy" },
  { id: "comfort", label: "Comfort" },
  { id: "quick", label: "Quick" },
  { id: "healthy", label: "Healthy" },
] as const;

interface Step1SquadSetupProps {
  livingSetup: LivingSetup;
  onSwitchLivingSetup: (setup: LivingSetup) => void;
  addressId: string;
  onSelectAddress: (addressId: string) => void;
  selectedAddress: VerifiedAddress;
  inviteUrl: string;
  squadCode: string;
  copiedLink: boolean;
  onCopyInvite: () => void;
  members: MemberPreferences[];
  onUpdateMember: (
    memberId: string,
    patch: Partial<Pick<MemberPreferences, "diet" | "budgetCap" | "mood">>
  ) => void;
  rankedRestaurants: Array<{ restaurant: SwiggyRestaurant; blend: BlendScoreResult }>;
  selectedRestaurantId: string;
  restaurantChosen: boolean;
  onSearchRestaurants: () => void;
  onSelectRestaurant: (restaurant: SwiggyRestaurant) => void;
}

export function Step1SquadSetup({
  livingSetup,
  onSwitchLivingSetup,
  addressId,
  onSelectAddress,
  selectedAddress,
  inviteUrl,
  squadCode,
  copiedLink,
  onCopyInvite,
  members,
  onUpdateMember,
  rankedRestaurants,
  selectedRestaurantId,
  restaurantChosen,
  onSearchRestaurants,
  onSelectRestaurant,
}: Step1SquadSetupProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* 1. Living Setup + Verified Gate Drop Zone + QR Invite */}
      <section className="rounded-2xl border border-orange-200 bg-orange-50/90 p-4 space-y-4 text-zinc-900">
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1.5 border border-orange-200">
          <button
            type="button"
            onClick={() => onSwitchLivingSetup("hostel")}
            className={`min-h-[44px] rounded-lg px-3 text-xs font-bold cursor-pointer transition-colors ${
              livingSetup === "hostel"
                ? "bg-[#C2410C] text-white"
                : "text-zinc-700 hover:bg-orange-50"
            }`}
          >
            Hostel Wing
          </button>
          <button
            type="button"
            onClick={() => onSwitchLivingSetup("pg_flat")}
            className={`min-h-[44px] rounded-lg px-3 text-xs font-bold cursor-pointer transition-colors ${
              livingSetup === "pg_flat"
                ? "bg-[#C2410C] text-white"
                : "text-zinc-700 hover:bg-orange-50"
            }`}
          >
            PG / Flat
          </button>
        </div>

        {/* Verified Gate Addresses */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-zinc-800">
              Verified Gate Drop Zone (First Name + Wing only)
            </span>
            <span className="rounded-full bg-emerald-100 border border-emerald-300 px-2.5 py-1 text-xs font-bold text-emerald-900">
              Saves ~{selectedAddress.etaSavedMins}m gate wait
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VERIFIED_GATE_ADDRESSES.filter((a) => a.setup === livingSetup).map((addr) => (
              <button
                key={addr.addressId}
                type="button"
                onClick={() => onSelectAddress(addr.addressId)}
                className={`min-h-[44px] rounded-xl border p-3 text-left cursor-pointer transition-colors ${
                  addressId === addr.addressId
                    ? "border-[#FC8019] bg-white ring-2 ring-orange-200"
                    : "border-zinc-200 bg-white hover:border-orange-300"
                }`}
              >
                <p className="text-xs font-bold text-zinc-900">{addr.label}</p>
                <p className="text-xs text-zinc-600 mt-0.5">
                  {addr.recipientFirstName} • {addr.wing} • {addr.gateNote}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Real QR Invite Card */}
        <div className="rounded-xl border border-orange-200 bg-white p-3.5 flex flex-col sm:flex-row items-center gap-3.5">
          <SquadQrCode url={inviteUrl} size={92} />
          <div className="flex-1 min-w-0 space-y-2 w-full">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-900">Scan or Share Join Link</span>
              <span className="font-mono text-xs text-[#9A3412] font-bold">{squadCode}</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                aria-label="Shareable invite URL"
                className="flex-1 min-w-0 min-h-[44px] rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 font-mono text-xs text-zinc-800"
              />
              <button
                type="button"
                onClick={onCopyInvite}
                className="min-h-[44px] min-w-[44px] rounded-lg bg-zinc-900 px-3.5 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer shrink-0"
              >
                {copiedLink ? "Copied!" : "Copy"}
              </button>
            </div>
            <Link
              href={`/join/${encodeURIComponent(squadCode)}`}
              target="_blank"
              className="inline-flex min-h-[44px] items-center text-xs font-bold text-[#9A3412] hover:underline"
            >
              Open /join/{squadCode} in new tab →
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Squad Member Preferences — Symmetrical 3-Column Row on Tablet/Desktop */}
      <section className="rounded-2xl border border-zinc-200 bg-white text-zinc-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-sm font-bold text-zinc-900">
            Squad Preferences ({members.length})
          </h3>
          <span className="text-xs font-semibold text-emerald-800">
            Room number never stored
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {members.map((member) => (
            <div
              key={member.id}
              className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-zinc-900">{member.firstName}</span>
                  {member.verifiedEmail && (
                    <span className="rounded-full bg-emerald-100 border border-emerald-300 px-2 py-0.5 text-xs font-bold text-emerald-900">
                      .edu
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-600 truncate">{member.wing}</p>
                <p className="text-xs font-extrabold text-[#9A3412]">Max ₹{member.budgetCap}</p>
              </div>

              <div className="space-y-1.5">
                <div className="grid grid-cols-3 gap-1">
                  {DIET_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateMember(member.id, { diet: opt.id })}
                      className={`min-h-[44px] rounded-lg px-1.5 text-xs font-bold border cursor-pointer transition-colors ${
                        member.diet === opt.id
                          ? "bg-[#C2410C] text-white border-[#C2410C]"
                          : "bg-white text-zinc-700 border-zinc-200 hover:border-orange-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {MOOD_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateMember(member.id, { mood: opt.id })}
                      className={`min-h-[44px] rounded-lg px-1.5 text-xs font-bold border cursor-pointer transition-colors ${
                        member.mood === opt.id
                          ? "bg-zinc-900 text-white border-zinc-900"
                          : "bg-white text-zinc-700 border-zinc-200 hover:border-orange-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Deterministic Blend Score Rankings — Symmetrical 2x2 Grid */}
      <section className="rounded-2xl border border-zinc-200 bg-white text-zinc-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h3 className="text-sm font-bold text-zinc-900">Deterministic Blend Score</h3>
            <p className="text-xs text-zinc-600">
              Scored on diet, budgetCap &amp; mood overlap
            </p>
          </div>
          <button
            type="button"
            onClick={onSearchRestaurants}
            className="min-h-[44px] rounded-xl bg-zinc-900 px-3.5 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer shrink-0"
          >
            Refresh MCP Search
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {rankedRestaurants.map(({ restaurant, blend }) => {
            const isChosen = restaurantChosen && selectedRestaurantId === restaurant.id;
            return (
              <div
                key={restaurant.id}
                className={`rounded-xl border p-3 flex flex-col justify-between gap-3 h-full ${
                  isChosen
                    ? "border-[#FC8019] bg-orange-50/40 ring-2 ring-orange-200"
                    : "border-zinc-200 bg-zinc-50/70"
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={restaurant.imageUrl}
                    alt={restaurant.name}
                    className="h-14 w-14 rounded-xl object-cover shrink-0 border border-orange-200"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-zinc-900 leading-snug">
                        {restaurant.name}
                      </h4>
                      <span className="rounded-full bg-orange-100 border border-orange-300 px-2 py-0.5 text-xs font-extrabold text-[#9A3412] shrink-0">
                        {blend.score}%
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600">
                      {restaurant.sla.slaString} • {restaurant.costForTwoMessage}
                    </p>
                  </div>
                </div>

                <p className="text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                  {blend.reasons.join(" • ")}
                </p>

                <button
                  type="button"
                  onClick={() => onSelectRestaurant(restaurant)}
                  className="w-full min-h-[44px] rounded-lg bg-[#C2410C] text-xs font-bold text-white hover:bg-[#9A3412] cursor-pointer transition-colors"
                >
                  {isChosen ? "Selected ✓ (Open Menu)" : "Select Restaurant"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
