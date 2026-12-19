"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  OPEN_WING_POOLS,
  type DietPreference,
  type MemberPreferences,
  type MoodTag,
} from "@/lib/swiggyMcpMock";
import {
  loadSquadSessionMeta,
  publishSquadEvent,
  type SquadSessionMeta,
} from "@/lib/squadSync";

const BUDGET_PRESETS = [100, 150, 200] as const;

const MOOD_OPTIONS: readonly { id: MoodTag; label: string }[] = [
  { id: "spicy", label: "Spicy" },
  { id: "comfort", label: "Comfort" },
  { id: "quick", label: "Quick" },
  { id: "healthy", label: "Healthy" },
] as const;

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function JoinSquadInner() {
  const params = useParams<{ code: string }>();
  const squadCode = decodeURIComponent(params?.code ?? "H4-WING-B");

  const fallbackPool = OPEN_WING_POOLS[0];
  const [sessionMeta, setSessionMeta] = useState<SquadSessionMeta>({
    squadCode,
    wing: fallbackPool.wing,
    restaurantId: fallbackPool.restaurantId,
    restaurantName: fallbackPool.restaurantName,
    closesAtSeconds: fallbackPool.closesAtSeconds,
  });

  const [secondsLeft, setSecondsLeft] = useState<number>(fallbackPool.closesAtSeconds);
  const [firstName, setFirstName] = useState<string>("");
  const [wing, setWing] = useState<string>(fallbackPool.wing);

  useEffect(() => {
    const loaded = loadSquadSessionMeta(squadCode);
    if (loaded) {
      setSessionMeta(loaded);
      setSecondsLeft(loaded.closesAtSeconds);
      setWing(loaded.wing);
    }
  }, [squadCode]);
  const [verifiedEmail, setVerifiedEmail] = useState<boolean>(true);
  const [diet, setDiet] = useState<DietPreference>("veg");
  const [budgetCap, setBudgetCap] = useState<number>(150);
  const [mood, setMood] = useState<MoodTag>("spicy");
  const [joinedMember, setJoinedMember] = useState<MemberPreferences | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = firstName.trim() || "Guest";
    const cleanedWing = wing.trim() || sessionMeta.wing;

    const member: MemberPreferences = {
      id: `mem_${Date.now().toString(36)}`,
      firstName: cleanedName,
      wing: cleanedWing,
      verifiedEmail,
      diet,
      budgetCap,
      mood,
    };

    publishSquadEvent({
      type: "MEMBER_JOINED",
      squadCode,
      member,
      timestamp: new Date().toISOString(),
    });

    setJoinedMember(member);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-zinc-900 px-4 py-6">
      <div className="w-full max-w-md mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-orange-100">
        {/* Swiggy-Orange Header */}
        <header className="bg-[#FC8019] text-white px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-100">
                Join Hostel Squad
              </p>
              <h1 className="text-lg font-extrabold tracking-tight">{sessionMeta.restaurantName}</h1>
            </div>
            <div className="rounded-xl bg-white/20 px-2.5 py-1 text-right shrink-0">
              <div className="text-[9px] font-semibold uppercase text-orange-100">
                Pool Closes
              </div>
              <div className="font-mono text-sm font-extrabold">{formatTimer(secondsLeft)}</div>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold">
              Code: {squadCode}
            </span>
            <span className="text-[11px] text-orange-50 truncate">{sessionMeta.wing}</span>
          </div>
        </header>

        <main className="p-5">
          {!joinedMember ? (
            <form onSubmit={handleJoinSubmit} className="space-y-4">
              {/* First Name + Wing */}
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="join-first-name"
                    className="block text-xs font-semibold text-zinc-700 mb-1"
                  >
                    First Name
                  </label>
                  <input
                    id="join-first-name"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="e.g. Kabir"
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="join-wing" className="text-xs font-semibold text-zinc-700">
                      Hostel Wing / PG Cluster
                    </label>
                    <span className="text-[10px] font-semibold text-emerald-700">
                      Room number is never shared
                    </span>
                  </div>
                  <input
                    id="join-wing"
                    type="text"
                    required
                    value={wing}
                    onChange={(e) => setWing(e.target.value)}
                    placeholder="e.g. Hostel H4 - Wing B"
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                </div>

                {/* College Email Verified Toggle/Badge */}
                <button
                  type="button"
                  onClick={() => setVerifiedEmail((v) => !v)}
                  aria-pressed={verifiedEmail}
                  className={`w-full rounded-xl border px-3 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    verifiedEmail
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-zinc-200 bg-zinc-50 text-zinc-600"
                  }`}
                >
                  <span>College Email (.edu/.ac.in) Verified</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold border border-current">
                    {verifiedEmail ? "Verified ✓" : "Unverified"}
                  </span>
                </button>
              </div>

              {/* Veg / Non-Veg Preference */}
              <div>
                <span className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Diet Preference
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "veg", label: "Veg Only" },
                      { id: "non-veg", label: "Non-Veg" },
                      { id: "any", label: "Either" },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setDiet(option.id)}
                      className={`rounded-xl border py-2 text-xs font-bold transition-colors cursor-pointer ${
                        diet === option.id
                          ? "bg-[#FC8019] text-white border-[#FC8019]"
                          : "bg-white text-zinc-700 border-zinc-200 hover:border-orange-300"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Budget Cap Slider + Pills */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="budget-cap-slider" className="text-xs font-semibold text-zinc-700">
                    Budget Cap
                  </label>
                  <span className="text-xs font-extrabold text-[#FC8019]">₹{budgetCap}</span>
                </div>
                <input
                  id="budget-cap-slider"
                  type="range"
                  min={75}
                  max={250}
                  step={5}
                  value={budgetCap}
                  onChange={(e) => setBudgetCap(Number(e.target.value))}
                  className="w-full accent-[#FC8019]"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  {BUDGET_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBudgetCap(preset)}
                      className={`rounded-lg border py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        budgetCap === preset
                          ? "border-[#FC8019] bg-orange-50 text-[#FC8019]"
                          : "border-zinc-200 bg-white text-zinc-600"
                      }`}
                    >
                      ₹{preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mood Pill */}
              <div>
                <span className="block text-xs font-semibold text-zinc-700 mb-1.5">Mood</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {MOOD_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setMood(option.id)}
                      className={`rounded-xl border py-2 text-xs font-bold transition-colors cursor-pointer ${
                        mood === option.id
                          ? "bg-zinc-900 text-white border-zinc-900"
                          : "bg-white text-zinc-700 border-zinc-200 hover:border-orange-300"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#FC8019] px-4 py-3 text-sm font-bold text-white hover:bg-[#e57214] transition-colors shadow-xs cursor-pointer"
              >
                Join Squad &amp; Sync Preferences
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-3 text-center">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white text-lg font-bold">
                ✓
              </div>
              <h2 className="text-base font-extrabold text-zinc-900">
                Joined Squad! Pick your dish or return to host view
              </h2>
              <p className="text-xs text-zinc-600">
                Synced <span className="font-bold">{joinedMember.firstName}</span> (
                {joinedMember.wing}) • {joinedMember.diet.toUpperCase()} • Max ₹
                {joinedMember.budgetCap} • {joinedMember.mood}
              </p>
              <Link
                href="/"
                className="inline-block w-full rounded-xl bg-[#FC8019] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#e57214] transition-colors"
              >
                Return to Host View
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function JoinSquadPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs text-zinc-500">
          Loading squad invite...
        </div>
      }
    >
      <JoinSquadInner />
    </Suspense>
  );
}
