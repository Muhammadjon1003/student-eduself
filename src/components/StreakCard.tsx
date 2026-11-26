import { Flame, Coins, Gift } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useState } from "react";

const dayLabels = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

const StreakCard = () => {
  const { user, profile, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const [claiming, setClaiming] = useState(false);

  const fmt = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const { data: streakDates } = useQuery({
    queryKey: ["user-streaks", user?.id],
    queryFn: async () => {
      const since = new Date();
      since.setDate(since.getDate() - 6);
      const { data } = await supabase
        .from("user_streaks").select("streak_date").eq("user_id", user!.id).gte("streak_date", fmt(since));
      return new Set((data || []).map((r: any) => r.streak_date));
    },
    enabled: !!user,
  });

  const today = new Date();
  const jsDay = today.getDay();
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const currentDayIndex = jsDay === 0 ? 6 : jsDay - 1; // 0 (Du) to 6 (Ya)
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + mondayOffset + i);
    return d;
  });
  const todayIso = fmt(today);
  const streakCount = profile?.streak_days || 0;

  // Eligible: all 7 of last 7 days active AND not claimed in last 7 days
  const allActive = streakDates && weekDays.every((d) => streakDates.has(fmt(d)));
  const lastClaim = profile?.last_weekly_bonus_at ? new Date(profile.last_weekly_bonus_at) : null;
  const cooldownOk = !lastClaim || (Date.now() - lastClaim.getTime()) > 7 * 24 * 3600 * 1000;
  const canClaim = allActive && cooldownOk;

  const claim = async () => {
    setClaiming(true);
    const { data, error } = await (supabase as any).rpc("claim_weekly_bonus");
    setClaiming(false);
    if (error) { toast({ title: "Xatolik", description: error.message, variant: "destructive" }); return; }
    if (!data?.ok) {
      toast({ title: "Hali emas", description: data?.error === "already_claimed" ? "Keyingi haftada qaytib keling" : "Haftaning hamma kunlarini bajaring" });
      return;
    }
    await refreshProfile();
    qc.invalidateQueries({ queryKey: ["user-streaks"] });
    toast({ title: "+1 coin! 🎉", description: "Haftalik bonus olindi" });
  };

  const activeDaysCount = weekDays.filter((d) => streakDates?.has(fmt(d))).length;

  return (
    <div className="bg-white dark:bg-[#0E1733] rounded-2xl p-4 sm:p-4.5 border border-[#E2E8F5] dark:border-[#1E2B54] shadow-card hover:shadow-hover transition-all duration-300 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          {/* Left: Animated Flame & Streak count */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-9 h-11 flex items-center justify-center shrink-0">
              <div className="duo-flame-aura" />
              <svg className="w-8 h-10" viewBox="0 0 100 120">
                <defs>
                  <linearGradient id="greenFlameMain" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#7DD3FC" />
                    <stop offset="50%" stopColor="#22c55e" />
                    <stop offset="100%" stopColor="#0057E7" />
                  </linearGradient>
                </defs>
                <path
                  className="duo-flame-main"
                  d="M50 5 C65 30 85 45 85 75 C85 100 68 115 50 115 C32 115 15 100 15 75 C15 45 35 30 50 5 Z"
                  fill="url(#greenFlameMain)"
                />
                <path
                  className="duo-flame-core"
                  d="M50 55 C56 68 64 76 64 88 C64 98 57 104 50 104 C43 104 36 98 36 88 C36 76 44 68 50 55 Z"
                  fill="#FFFFFF"
                />
              </svg>
            </div>

            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight bg-gradient-to-b from-[#22c55e] to-[#0057E7] dark:from-[#bbf7d0] dark:to-[#22c55e] bg-clip-text text-transparent">
                  {streakCount}
                </span>
                <span className="text-xs font-mono font-bold text-[#0057E7] dark:text-[#7DD3FC] uppercase tracking-wide truncate">
                  streak
                </span>
              </div>
              <p className="text-[10px] text-[#4E6185] dark:text-[#7DD3FC]/80 font-medium truncate">
                {canClaim ? "🎁 Bonus tayyor!" : "Kunlik o'sish"}
              </p>
            </div>
          </div>

          {/* Right: Claim bonus button */}
          <button
            onClick={claim}
            disabled={!canClaim || claiming}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1 transition-all shrink-0 shadow-xs ${
              canClaim
                ? "bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-amber-950 hover:scale-105 active:scale-95 animate-pulse cursor-pointer"
                : "bg-[#F2F6FF] dark:bg-[#0B1228] text-muted-foreground border border-[#E2E8F5] dark:border-[#1E2B54]"
            }`}
          >
            {canClaim ? <Gift className="w-3.5 h-3.5" /> : <Coins className="w-3.5 h-3.5 text-amber-500" />}
            <span>+1 Coin</span>
          </button>
        </div>

        {/* Monday - Sunday Timeline: Yagona uzluksiz yonuvchi chiziq (hech qanday nuqtalarsiz) */}
        <div className="mt-3.5 pt-1">
          {/* Day labels row */}
          <div className="grid grid-cols-7 text-center mb-1.5">
            {dayLabels.map((lbl, i) => {
              const isToday = i === currentDayIndex;
              const isPast = i < currentDayIndex;
              return (
                <span
                  key={lbl}
                  className={`text-[11px] font-mono transition-colors ${
                    isToday
                      ? "text-[#22c55e] dark:text-[#7DD3FC] font-black scale-110 drop-shadow-[0_0_8px_rgba(0,180,255,0.7)]"
                      : isPast
                      ? "text-[#0057E7] dark:text-blue-400 font-bold"
                      : "text-zinc-400 dark:text-zinc-500 font-semibold"
                  }`}
                >
                  {lbl}
                </span>
              );
            })}
          </div>

          {/* Smooth Glowing Line without any dots */}
          <div className="w-full h-2.5 bg-[#E2E8F5] dark:bg-[#153824] rounded-full overflow-hidden relative shadow-inner my-2">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0057E7] via-[#22c55e] to-[#7DD3FC] shadow-[0_0_16px_rgba(0,180,255,1),0_0_28px_rgba(0,136,255,0.75)] transition-all duration-700"
              style={{
                width: `${Math.max(14, ((currentDayIndex + 1) / 7) * 100)}%`,
              }}
            />
          </div>

          {/* Footer info: current day and remaining days */}
          <div className="flex items-center justify-between mt-1 text-[10px] font-mono text-[#4E6185] dark:text-[#7DD3FC]/70">
            <span className="flex items-center gap-1 text-[#0057E7] dark:text-[#7DD3FC] font-bold">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#22c55e] shadow-[0_0_6px_#22c55e]" />
              Bugun: {dayLabels[currentDayIndex]}
            </span>
            <span>{canClaim ? "Bonus tayyor!" : `${7 - activeDaysCount} kun qoldi`}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StreakCard;
