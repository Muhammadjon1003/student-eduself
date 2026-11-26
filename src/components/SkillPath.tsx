import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, CheckCircle2, Star, Play, Sparkles, Target } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import SatSkillPath from "./SatSkillPath";

const SELECTED_KEY = "selected-subject-id";

const SkillPath = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    try { return localStorage.getItem(SELECTED_KEY); } catch { return null; }
  });

  // React to changes made from the Subjects page (custom event + storage)
  useEffect(() => {
    const onStorage = () => {
      try { setSelectedId(localStorage.getItem(SELECTED_KEY)); } catch {}
    };
    const onCustom = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id) setSelectedId(id);
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("subject-selected", onCustom as EventListener);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("subject-selected", onCustom as EventListener);
    };
  }, []);

  const { data: subject } = useQuery({
    queryKey: ["skillpath-subject", selectedId],
    queryFn: async () => {
      if (selectedId && selectedId !== "sat") {
        const { data } = await supabase.from("subjects").select("*").eq("id", selectedId).maybeSingle();
        if (data) return data;
      }
      // Fallback: first active subject (Dasturlash if present)
      const { data: prog } = await supabase
        .from("subjects").select("*").eq("name", "Dasturlash").maybeSingle();
      if (prog) return prog;
      const { data } = await supabase
        .from("subjects").select("*").eq("is_active", true).order("order_index").limit(1).maybeSingle();
      return data;
    },
    enabled: selectedId !== "sat",
  });

  const { data: topics } = useQuery({
    queryKey: ["skillpath-topics", subject?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("topics")
        .select("*")
        .eq("subject_id", subject!.id)
        .eq("is_active", true)
        .order("order_index")
        .limit(6);
      return data || [];
    },
    enabled: !!subject?.id && selectedId !== "sat",
  });

  const { data: progress } = useQuery({
    queryKey: ["skillpath-progress", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("lesson_progress").select("topic_id, status").eq("user_id", user!.id);
      return new Set((data || []).filter((p: any) => p.status === "completed").map((p: any) => p.topic_id));
    },
    enabled: !!user && selectedId !== "sat",
  });

  // Agar SAT tanlangan bo'lsa, alohida SAT SkillPath komponenti ko'rsatiladi
  if (selectedId === "sat") {
    return <SatSkillPath onSwitchSubject={(newId) => setSelectedId(newId)} />;
  }

  if (!subject || !topics?.length) {
    return (
      <div className="bg-card rounded-2xl p-4 border-2 border-border text-center">
        <p className="text-sm font-semibold text-muted-foreground">Yuklanmoqda...</p>
      </div>
    );
  }

  const firstIncompleteIdx = topics.findIndex((t) => !progress?.has(t.id));
  const completedCount = topics.filter((t) => progress?.has(t.id)).length;

  const openTopic = (topicId: string, topicName: string, locked: boolean) => {
    if (locked) return;
    navigate(`/test?subject=${subject.id}&topic=${encodeURIComponent(topicName)}&topicId=${topicId}`);
  };

  const openAll = () => navigate(`/subjects/${subject.id}`);

  return (
    <div className="bg-white dark:bg-[#0F2D1E] rounded-3xl p-5 sm:p-6 border border-[#E5EDE7] dark:border-[#1E4530] shadow-card hover:shadow-hover transition-all">
      {/* Fan sarlavhasi va rivojlanish ko'rsatkichi */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#E5EDE7] dark:border-[#1E4530]">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">{subject.icon}</span>
            <h3 className="font-display font-extrabold text-base sm:text-lg text-[#004d24] dark:text-[#F0FDF4] tracking-tight">
              {subject.name} darslari
            </h3>
          </div>
          <p className="text-xs text-[#5E7A66] dark:text-[#86efac]/80 font-semibold mt-1">
            {completedCount}/{topics.length} mavzu yakunlangan ({Math.round((completedCount / topics.length) * 100)}%)
          </p>
          <div className="w-44 sm:w-56 h-1.5 bg-[#E5EDE7] dark:bg-[#1E4530] rounded-full overflow-hidden mt-1.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#006830] to-[#3CB84C] transition-all duration-500"
              style={{ width: `${(completedCount / topics.length) * 100}%` }}
            />
          </div>
        </div>

        <button
          onClick={openAll}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#3CB84C]/10 dark:bg-[#3CB84C]/20 hover:bg-[#3CB84C]/25 text-[#006830] dark:text-emerald-400 transition-all font-bold text-xs cursor-pointer shadow-xs"
        >
          <Star className="w-4 h-4 fill-[#3CB84C] text-[#3CB84C]" />
          <span>Barcha mavzular →</span>
        </button>
      </div>

      {/* Darslar yo'li (Skill Path) */}
      <div className="relative flex flex-col items-center gap-3 pt-4">
        {topics.map((topic, i) => {
          const done = progress?.has(topic.id);
          const isCurrent = i === firstIncompleteIdx;
          const isNextAfterCurrent = firstIncompleteIdx !== -1 && i === firstIncompleteIdx + 1;
          const locked = !done && firstIncompleteIdx !== -1 && i > firstIncompleteIdx;
          // Desktopda kengroq, mobil qurilmalarda ixchamroq zigzag siljishi
          const offset = i % 2 === 0 ? "-32px sm:-48px" : "32px sm:48px";

          return (
            <div key={topic.id} className="relative w-full flex flex-col items-center">
              {i > 0 && (
                <div
                  className={`w-1.5 h-8 rounded-full mb-1 transition-all ${
                    done || isCurrent
                      ? "bg-gradient-to-b from-[#3CB84C] to-[#22c55e]"
                      : "bg-[#E5EDE7] dark:bg-[#1E4530]"
                  }`}
                />
              )}

              {/* Tugma va uning ustidagi 'Boshlash' ishorasi */}
              <div className="relative flex flex-col items-center" style={{ marginLeft: offset }}>
                {/* 1-dars / Joriy dars uchun 'Boshlash' matnli yo'riqnomasi */}
                {isCurrent && (
                  <div className="absolute -top-10 z-20 flex flex-col items-center animate-bounce">
                    <div className="px-3.5 py-1 rounded-full bg-gradient-to-r from-[#006830] via-[#22c55e] to-[#3CB84C] text-white text-[11px] font-black uppercase tracking-wider shadow-[0_4px_14px_rgba(34,197,94,0.45)] flex items-center gap-1.5 whitespace-nowrap">
                      <Play className="w-3 h-3 fill-white" />
                      <span>Boshlash</span>
                    </div>
                    <div className="w-2 h-2 bg-[#22c55e] rotate-45 -mt-1 shadow-xs" />
                  </div>
                )}

                <button
                  onClick={() => openTopic(topic.id, topic.name, !!locked)}
                  disabled={locked}
                  className={`relative flex items-center justify-center w-16 h-16 sm:w-18 sm:h-18 rounded-full transition-all duration-300 cursor-pointer ${
                    done
                      ? "bg-gradient-to-tr from-[#006830] to-[#22c55e] text-white shadow-[0_5px_0_0_#004d24] hover:scale-105 active:shadow-none active:translate-y-1"
                      : isCurrent
                      ? "bg-gradient-to-tr from-amber-400 via-amber-500 to-amber-600 text-amber-950 shadow-[0_5px_0_0_#b45309] ring-4 ring-[#3CB84C]/35 animate-pulse-scale active:shadow-none active:translate-y-1"
                      : isNextAfterCurrent
                      ? "bg-[#F2F7F3] dark:bg-[#0C2418] border-2 border-dashed border-[#3CB84C]/60 text-muted-foreground shadow-xs cursor-not-allowed"
                      : "bg-[#F2F7F3] dark:bg-[#0C2418] border border-[#E5EDE7] dark:border-[#1E4530] text-muted-foreground/60 shadow-xs cursor-not-allowed opacity-80"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-8 h-8 text-white drop-shadow-xs" />
                  ) : isCurrent ? (
                    <Play className="w-8 h-8 text-amber-950 fill-amber-950 ml-0.5" />
                  ) : isNextAfterCurrent ? (
                    <Lock className="w-6 h-6 text-[#006830] dark:text-[#86efac]" />
                  ) : (
                    <Lock className="w-6 h-6 text-muted-foreground" />
                  )}

                  {done && (
                    <div className="absolute -top-1 -right-1 bg-amber-400 rounded-full p-0.5 shadow-xs">
                      <Star className="w-4 h-4 text-amber-950 fill-amber-950" />
                    </div>
                  )}

                  {isNextAfterCurrent && (
                    <span className="absolute -bottom-2 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-[#3CB84C]/15 text-[#006830] dark:text-[#86efac] border border-[#3CB84C]/30 shadow-xs whitespace-nowrap">
                      Keyingi dars
                    </span>
                  )}
                </button>

                {/* Dars nomi: Qisqartirilmagan, to'liq va keng sarlavha */}
                <p
                  className={`text-xs sm:text-sm font-bold mt-2 text-center max-w-[240px] sm:max-w-[300px] leading-snug ${
                    isCurrent
                      ? "text-[#006830] dark:text-[#86efac] font-extrabold"
                      : done
                      ? "text-[#004d24] dark:text-[#F0FDF4]"
                      : isNextAfterCurrent
                      ? "text-[#22402A] dark:text-[#E2E8F0] font-semibold"
                      : "text-muted-foreground font-medium"
                  }`}
                >
                  {topic.icon ? `${topic.icon} ` : ""}{topic.name}
                </p>
              </div>
            </div>
          );
        })}

        {/* Goal-gradient qoidasi: keyingi darsni ochish bo'yicha yo'naltiruvchi maslahat */}
        <div className="w-full mt-6 p-3 sm:p-3.5 rounded-2xl bg-[#F2F7F3] dark:bg-[#0C2418] border border-[#E5EDE7] dark:border-[#1E4530] flex items-center justify-center gap-2.5 text-xs font-semibold text-[#5E7A66] dark:text-[#86efac]/80 text-center">
          <Target className="w-4 h-4 text-[#006830] dark:text-[#86efac] shrink-0" />
          <span><strong>1 ta dars</strong> yakunlansa, keyingisi avtomatik ochiladi</span>
        </div>
      </div>
    </div>
  );
};

export default SkillPath;
