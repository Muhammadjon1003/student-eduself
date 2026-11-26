import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Lock, Check, Star, Trophy, Sparkles, Loader2, Play, Award } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";

type Chapter = { id: string; name: string; description: string | null; icon: string | null; order_index: number };
type Topic = { id: string; chapter_id: string | null; name: string; description: string | null; icon: string | null; order_index: number; difficulty_level: number };

const TopicsRoadmap = () => {
  const navigate = useNavigate();
  const { subjectId } = useParams<{ subjectId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [generating, setGenerating] = useState(false);

  const { data: subject } = useQuery({
    queryKey: ["subject", subjectId],
    queryFn: async () => {
      const { data } = await supabase.from("subjects").select("*").eq("id", subjectId!).single();
      return data;
    },
    enabled: !!subjectId,
  });

  const { data: placement, isLoading: plLoading } = useQuery({
    queryKey: ["placement", user?.id, subjectId],
    queryFn: async () => {
      const { data } = await (supabase as any).from("subject_placements").select("*")
        .eq("user_id", user!.id).eq("subject_id", subjectId!).maybeSingle();
      return data;
    },
    enabled: !!user && !!subjectId,
  });

  const { data: chapters, isLoading: chLoading } = useQuery({
    queryKey: ["chapters", subjectId],
    queryFn: async () => {
      const { data } = await (supabase as any).from("chapters").select("*")
        .eq("subject_id", subjectId!).eq("is_active", true).order("order_index", { ascending: true });
      return (data || []) as Chapter[];
    },
    enabled: !!subjectId,
  });

  const { data: topics } = useQuery({
    queryKey: ["topics", subjectId],
    queryFn: async () => {
      const { data } = await supabase.from("topics").select("*")
        .eq("subject_id", subjectId!).eq("is_active", true).order("order_index", { ascending: true });
      return (data || []) as Topic[];
    },
    enabled: !!subjectId,
  });

  const { data: progress } = useQuery({
    queryKey: ["lesson-progress", user?.id, subjectId],
    queryFn: async () => {
      const { data } = await supabase.from("lesson_progress").select("*").eq("user_id", user!.id);
      const map: Record<string, any> = {};
      (data || []).forEach((p: any) => { map[p.topic_id] = p; });
      return map;
    },
    enabled: !!user,
  });

  // Auto-generate curriculum once placement is done
  useEffect(() => {
    if (!subject || chLoading || plLoading || generating) return;
    if (!placement) return; // wait for placement
    if (chapters && chapters.length === 0) {
      setGenerating(true);
      supabase.functions.invoke("generate-curriculum", {
        body: { subjectId: subject.id, subjectName: subject.name, level: placement.level },
      }).then(({ error }) => {
        if (error) {
          toast({ title: "AI o'quv reja yaratolmadi", description: error.message, variant: "destructive" });
        } else {
          toast({ title: "✨ AI shaxsiy o'quv reja tayyor!", description: `Sizning darajangizga moslashtirildi` });
          qc.invalidateQueries({ queryKey: ["chapters", subjectId] });
          qc.invalidateQueries({ queryKey: ["topics", subjectId] });
        }
        setGenerating(false);
      });
    }
  }, [subject, chapters, placement, chLoading, plLoading, generating, qc, subjectId, toast]);

  const startTopic = (topicId: string, topicName: string) => {
    navigate(`/test?subject=${subjectId}&topic=${encodeURIComponent(topicName)}&topicId=${topicId}`);
  };

  const startPlacement = () => {
    navigate(`/test?subject=${subjectId}&placement=1&topic=${encodeURIComponent((subject?.name || "") + " bilim darajasini aniqlash")}`);
  };

  const completedIds = new Set(Object.values(progress || {}).filter((p: any) => p.status === "completed").map((p: any) => p.topic_id));
  const totalTopics = topics?.length || 0;
  const completedCount = topics?.filter((t) => completedIds.has(t.id)).length || 0;
  const pct = totalTopics > 0 ? Math.round((completedCount / totalTopics) * 100) : 0;

  // Build flat list ordered by chapter -> topic, with first incomplete = current
  const flat: Array<{ chapter: Chapter; topic: Topic; chIdx: number; chTopicIdx: number }> = [];
  (chapters || []).forEach((ch, chIdx) => {
    (topics || []).filter((t) => t.chapter_id === ch.id).forEach((topic, chTopicIdx) => {
      flat.push({ chapter: ch, topic, chIdx, chTopicIdx });
    });
  });
  const firstIncompleteIdx = flat.findIndex((x) => !completedIds.has(x.topic.id));

  // ============ PLACEMENT GATE ============
  if (!plLoading && !placement && subject) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto">
          <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
            <button onClick={() => navigate("/")} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
            <h1 className="font-display font-black text-base">{subject.icon} {subject.name}</h1>
          </header>
          <main className="px-4 py-8">
            <div className="bg-gradient-to-br from-primary/15 via-secondary/10 to-accent/15 rounded-3xl p-6 text-center border-2 border-primary/20">
              <div className="w-20 h-20 mx-auto rounded-3xl bg-primary flex items-center justify-center shadow-[0_5px_0_0_hsl(145_63%_38%)] mb-4">
                <Award className="w-10 h-10 text-primary-foreground" />
              </div>
              <h2 className="font-display font-black text-2xl">Bilim darajangizni aniqlaymiz</h2>
              <p className="text-sm text-muted-foreground font-semibold mt-2">
                {subject.name} bo'yicha qisqa test ishlang. AI sizning darajangizga moslashtirilgan o'quv reja tuzadi.
              </p>
              <div className="grid grid-cols-3 gap-2 mt-5 text-xs">
                <div className="bg-card rounded-xl p-2.5 border-2 border-border">
                  <p className="font-extrabold text-primary text-lg">~5</p>
                  <p className="font-semibold text-muted-foreground">daqiqa</p>
                </div>
                <div className="bg-card rounded-xl p-2.5 border-2 border-border">
                  <p className="font-extrabold text-secondary text-lg">8</p>
                  <p className="font-semibold text-muted-foreground">savol</p>
                </div>
                <div className="bg-card rounded-xl p-2.5 border-2 border-border">
                  <p className="font-extrabold text-accent text-lg">AI</p>
                  <p className="font-semibold text-muted-foreground">tahlil</p>
                </div>
              </div>
              <button onClick={startPlacement} className="mt-6 w-full btn-3d-green h-14 rounded-2xl font-display font-black text-base flex items-center justify-center gap-2">
                <Sparkles className="w-5 h-5" /> Boshlash
              </button>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate("/")} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <div className="flex-1">
            <p className="text-[10px] font-bold text-muted-foreground uppercase">Fan</p>
            <h1 className="font-display font-black text-base leading-tight">
              {subject?.icon} {subject?.name || "Yuklanmoqda..."}
            </h1>
          </div>
          {placement && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-secondary/15">
              <span className="text-[10px] font-extrabold text-secondary">Lvl {placement.level}</span>
            </div>
          )}
          <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-accent/15">
            <Trophy className="w-4 h-4 text-accent" />
            <span className="text-xs font-extrabold text-accent">{completedCount}/{totalTopics}</span>
          </div>
        </header>

        <div className="px-4 pt-4">
          <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs font-bold text-muted-foreground mt-1 text-center">{pct}% bajarildi</p>
        </div>

        <main className="px-4 py-4 pb-24 space-y-6">
          {generating && (
            <div className="bg-card rounded-2xl border-2 border-border p-6 text-center">
              <Loader2 className="w-10 h-10 text-primary mx-auto animate-spin mb-2" />
              <p className="font-display font-black">AI o'quv reja yaratmoqda...</p>
              <p className="text-xs text-muted-foreground font-semibold mt-1">Bu bir necha soniya oladi</p>
            </div>
          )}

          {!generating && (chapters?.length || 0) === 0 && (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-muted-foreground">Boblar topilmadi</p>
            </div>
          )}

          {chapters?.map((ch, chIdx) => {
            const chTopics = (topics || []).filter((t) => t.chapter_id === ch.id);
            const chDone = chTopics.length > 0 && chTopics.every((t) => completedIds.has(t.id));
            const chCompletedCount = chTopics.filter((t) => completedIds.has(t.id)).length;

            return (
              <div key={ch.id} className="space-y-3">
                {/* Chapter header banner */}
                <div className={`rounded-2xl p-4 border-2 ${chDone ? "bg-primary/10 border-primary/30" : "bg-card border-border"}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0 ${chDone ? "bg-primary" : "bg-secondary/20"}`}>
                      {chDone ? <Check className="w-6 h-6 text-primary-foreground" /> : <span>{ch.icon || "📦"}</span>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-extrabold text-muted-foreground uppercase">Bob {chIdx + 1}</span>
                      <h3 className="font-display font-black text-base truncate">{ch.name}</h3>
                      <p className="text-[11px] font-semibold text-muted-foreground truncate">{ch.description}</p>
                    </div>
                  </div>
                  {chTopics.length > 0 && (
                    <div className="mt-3 flex items-center gap-2">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(chCompletedCount / chTopics.length) * 100}%` }} />
                      </div>
                      <span className="text-[10px] font-bold text-muted-foreground">{chCompletedCount}/{chTopics.length}</span>
                    </div>
                  )}
                </div>

                {/* Zigzag topic path */}
                <div className="relative flex flex-col items-center gap-1 py-2">
                  {chTopics.map((topic, tIdx) => {
                    const globalIdx = flat.findIndex((x) => x.topic.id === topic.id);
                    const done = completedIds.has(topic.id);
                    const isCurrent = globalIdx === firstIncompleteIdx;
                    const locked = !done && globalIdx > firstIncompleteIdx;
                    const offset = tIdx % 4 === 0 ? "0" : tIdx % 4 === 1 ? "60px" : tIdx % 4 === 2 ? "0" : "-60px";
                    const stars = progress?.[topic.id]?.stars || 0;

                    return (
                      <div key={topic.id} className="relative w-full flex flex-col items-center">
                        {tIdx > 0 && (
                          <div className={`w-1 h-5 rounded-full mb-1 ${done || isCurrent ? "bg-primary" : "bg-muted"}`} />
                        )}
                        <button
                          onClick={() => !locked && startTopic(topic.id, topic.name)}
                          disabled={locked}
                          style={{ marginLeft: offset }}
                          className={`relative flex items-center justify-center w-16 h-16 rounded-full transition-all duration-300 ${
                            done ? "bg-primary shadow-[0_4px_0_0_hsl(145_63%_38%)] active:shadow-none active:translate-y-1"
                            : isCurrent ? "bg-accent shadow-[0_4px_0_0_hsl(45_100%_38%)] active:shadow-none active:translate-y-1 animate-pulse-scale"
                            : locked ? "bg-muted shadow-[0_4px_0_0_hsl(220_14%_82%)]"
                            : "bg-secondary shadow-[0_4px_0_0_hsl(265_70%_44%)] active:shadow-none active:translate-y-1"
                          }`}
                        >
                          {done ? <Check className="w-7 h-7 text-primary-foreground" />
                            : isCurrent ? <Play className="w-7 h-7 text-accent-foreground fill-accent-foreground ml-0.5" />
                            : locked ? <Lock className="w-6 h-6 text-muted-foreground" />
                            : <span className="text-2xl">{topic.icon || "📘"}</span>}
                          {done && stars > 0 && (
                            <div className="absolute -top-1.5 -right-1.5 flex">
                              {[1, 2, 3].map((s) => (
                                <Star key={s} className={`w-3 h-3 ${s <= stars ? "text-accent fill-accent" : "text-muted-foreground/40"}`} />
                              ))}
                            </div>
                          )}
                        </button>
                        <p className={`text-xs font-bold mt-1.5 text-center max-w-[160px] truncate ${locked ? "text-muted-foreground" : "text-foreground"}`} style={{ marginLeft: offset }}>
                          {topic.name}
                        </p>
                        {isCurrent && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-accent mt-0.5" style={{ marginLeft: offset }}>
                            <Sparkles className="w-2.5 h-2.5" /> Hozir boshlang
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </main>
      </div>
    </div>
  );
};

export default TopicsRoadmap;
