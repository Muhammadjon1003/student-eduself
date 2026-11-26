import { Target, CheckCircle2, Sparkles } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type Quest = { id: string; title: string; progress: number; total: number; xp: number; done: boolean };

const DailyQuests = () => {
  const { user } = useAuth();
  const { data: quests = [], isLoading } = useQuery({
    queryKey: ["daily-quests", user?.id],
    queryFn: async () => {
      const { data } = await (supabase as any).rpc("get_daily_quests");
      return (data || []) as Quest[];
    },
    enabled: !!user,
    refetchInterval: 30000,
  });

  // Agar yuklanayotgan bo'lsa, statik 0/0 o'rniga zamonaviy skeleton shimmer ko'rsatiladi
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-[#0E1733] rounded-2xl p-4 sm:p-4.5 border border-[#E2E8F5] dark:border-[#1E2B54] shadow-card animate-pulse space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-500/15 dark:bg-blue-950/60" />
            <div className="w-24 h-4 bg-zinc-200 dark:bg-blue-950/60 rounded" />
          </div>
          <div className="w-8 h-4 bg-zinc-200 dark:bg-blue-950/60 rounded" />
        </div>
        <div className="h-2 bg-blue-500/10 dark:bg-blue-950/40 rounded-full" />
        <div className="space-y-2">
          <div className="h-10 bg-zinc-100 dark:bg-[#0B1228] rounded-xl border border-[#E2E8F5]/60 dark:border-[#1E2B54]/60" />
          <div className="h-10 bg-zinc-100 dark:bg-[#0B1228] rounded-xl border border-[#E2E8F5]/60 dark:border-[#1E2B54]/60" />
        </div>
      </div>
    );
  }

  // Agar vazifalar mavjud bo'lmasa yoki yuklanmasa, bo'sh 0/0 kartani ko'rsatmay yashiramiz
  if (quests.length === 0) {
    return null;
  }

  const totalDone = quests.filter(q => q.done).length;
  const chestProgress = quests.length ? (totalDone / quests.length) * 100 : 0;

  return (
    <div className="bg-white dark:bg-[#0E1733] rounded-2xl p-4 sm:p-4.5 border border-[#E2E8F5] dark:border-[#1E2B54] shadow-card hover:shadow-hover transition-all duration-300 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#0088FF]/15 flex items-center justify-center shrink-0">
              <Target className="w-3.5 h-3.5 text-[#0057E7] dark:text-blue-300" />
            </div>
            <h3 className="font-display font-extrabold text-[#0B1F52] dark:text-[#F0F6FF] text-xs sm:text-sm tracking-tight truncate">Kunlik vazifalar</h3>
          </div>
          <span className="text-xs font-mono font-bold text-[#0057E7] dark:text-blue-400 shrink-0">{totalDone}/{quests.length}</span>
        </div>

        <div className="h-2 bg-blue-500/15 dark:bg-blue-500/20 rounded-full overflow-hidden mb-3 relative">
          <div className="h-full rounded-full bg-gradient-to-r from-[#0057E7] via-[#22c55e] to-[#7DD3FC] transition-all duration-700 shadow-[0_0_8px_rgba(0,180,255,0.5)]" style={{ width: `${chestProgress}%` }} />
        </div>

        <div className="space-y-2">
          {quests.map((q) => (
            <div key={q.id} className={`flex items-center gap-2 p-2 rounded-xl border border-transparent transition-all ${
              q.done ? "bg-[#0088FF]/5 border-[#0088FF]/20" : "bg-[#F2F6FF] dark:bg-[#0B1228] border-[#E2E8F5] dark:border-[#1E2B54]"
            }`}>
              <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                q.done ? "bg-[#0088FF] text-white shadow-xs" : "border border-[#E2E8F5] dark:border-[#1E2B54] text-muted-foreground"
              }`}>
                {q.done ? <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                  : <span className="text-[11px] font-mono font-bold">{q.progress}</span>}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-[11px] font-bold leading-tight truncate ${q.done ? "line-through text-muted-foreground" : "text-[#0B1F52] dark:text-[#F0F6FF]"}`}>{q.title}</p>
                {!q.done && (
                  <div className="mt-1 h-1 bg-blue-500/15 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#0057E7] to-[#0088FF] transition-all duration-500" style={{ width: `${(q.progress / q.total) * 100}%` }} />
                  </div>
                )}
              </div>
              <div className={`flex items-center gap-0.5 px-2 py-0.5 rounded-md font-mono text-[11px] font-bold shrink-0 ${
                q.done ? "bg-amber-400/20 text-amber-700 dark:text-amber-300" : "bg-[#0088FF]/15 text-[#0057E7] dark:text-blue-400"
              }`}>
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>+{q.xp}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DailyQuests;
