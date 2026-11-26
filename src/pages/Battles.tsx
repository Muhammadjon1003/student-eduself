import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Swords, Clock, Trophy, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";

interface BQ { question: string; options: string[]; correct_index: number }

const Battles = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const challengeFriend = params.get("challenge");
  const { user, awardXP } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [activeBattle, setActiveBattle] = useState<any | null>(null);
  const [questions, setQuestions] = useState<BQ[]>([]);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState<number | null>(null);
  const [opponentProfile, setOpponentProfile] = useState<any>(null);
  const [finishing, setFinishing] = useState(false);

  const { data: battles } = useQuery({
    queryKey: ["my-battles", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("battles")
        .select("*")
        .or(`challenger_id.eq.${user!.id},opponent_id.eq.${user!.id}`)
        .order("created_at", { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  // Auto-open challenge from friends page
  useEffect(() => {
    if (challengeFriend && user) {
      void createBattle(challengeFriend);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challengeFriend, user]);

  // Realtime updates
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel("battles-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "battles" }, () => {
        qc.invalidateQueries({ queryKey: ["my-battles"] });
        if (activeBattle) {
          supabase.from("battles").select("*").eq("id", activeBattle.id).single().then(({ data }) => {
            if (data) setActiveBattle(data);
          });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, qc, activeBattle]);

  const createBattle = async (opponentId: string) => {
    const { data: gen, error: genErr } = await supabase.functions.invoke("generate-questions", {
      body: { language: (typeof localStorage!=="undefined" && localStorage.getItem("eduself-lang")) || "uz", subject: "Umumiy bilim", difficulty: 2, count: 5, mcq_only: true },
    });
    if (genErr || !gen?.questions?.length) {
      toast({ title: "Savollar yaratolmadi", variant: "destructive" });
      return;
    }
    const qs: BQ[] = gen.questions.map((q: any) => ({
      question: q.question_text,
      options: q.options,
      correct_index: Number(q.correct_answer),
    }));

    const { data: battle, error } = await supabase.from("battles").insert({
      challenger_id: user!.id,
      opponent_id: opponentId,
      status: "active",
      questions: qs as any,
    }).select().single();

    if (error) { toast({ title: "Xatolik", description: error.message, variant: "destructive" }); return; }
    qc.invalidateQueries({ queryKey: ["my-battles"] });
    void openBattle(battle);
  };

  const openBattle = async (battle: any) => {
    setActiveBattle(battle);
    setQuestions(battle.questions || []);
    setIdx(0); setScore(0); setAnswered(null);
    const otherId = battle.challenger_id === user?.id ? battle.opponent_id : battle.challenger_id;
    const { data: prof } = await (supabase as any).from("public_profiles").select("*").eq("user_id", otherId).single();
    setOpponentProfile(prof);
  };

  const submitAnswer = async (i: number) => {
    if (answered !== null) return;
    setAnswered(i);
    const correct = questions[idx].correct_index === i;
    const newScore = correct ? score + 1 : score;
    if (correct) setScore(newScore);

    setTimeout(async () => {
      if (idx + 1 >= questions.length) {
        // Save score
        setFinishing(true);
        const isChallenger = activeBattle.challenger_id === user!.id;
        const updates: any = isChallenger ? { challenger_score: newScore } : { opponent_score: newScore };
        // Determine winner if both played
        const otherScore = isChallenger ? activeBattle.opponent_score : activeBattle.challenger_score;
        const bothDone = (isChallenger ? activeBattle.opponent_score : activeBattle.challenger_score) > 0 || activeBattle.status === "active";
        if (bothDone && otherScore > 0) {
          updates.status = "completed";
          updates.completed_at = new Date().toISOString();
          updates.winner_id = newScore > otherScore ? user!.id : (newScore < otherScore ? (isChallenger ? activeBattle.opponent_id : activeBattle.challenger_id) : null);
        }
        await supabase.from("battles").update(updates).eq("id", activeBattle.id);
        await awardXP(newScore * 15);
        toast({ title: `Yakun: ${newScore}/${questions.length}`, description: `+${newScore * 15} XP` });
        setFinishing(false);
        setActiveBattle(null);
      } else {
        setIdx((x) => x + 1); setAnswered(null);
      }
    }, 1200);
  };

  if (activeBattle && questions.length > 0) {
    const q = questions[idx];
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto">
          <header className="sticky top-0 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
            <button onClick={() => setActiveBattle(null)} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
            <Swords className="w-5 h-5 text-secondary" />
            <h1 className="font-display font-black text-sm flex-1">vs {opponentProfile?.display_name || "Raqib"}</h1>
            <span className="font-display font-black text-sm text-primary">{score}/{questions.length}</span>
          </header>
          <main className="px-4 py-6">
            <div className="text-center mb-3">
              <p className="text-xs font-bold text-muted-foreground">Savol {idx + 1}/{questions.length}</p>
            </div>
            <div className="bg-card rounded-2xl border-2 border-border p-5 shadow-card mb-4">
              <h2 className="font-display font-black text-base">{q.question}</h2>
            </div>
            <div className="space-y-2">
              {q.options.map((opt, i) => {
                let style = "bg-card border-2 border-border";
                if (answered !== null) {
                  if (i === q.correct_index) style = "bg-primary/10 border-2 border-primary";
                  else if (i === answered) style = "bg-destructive/10 border-2 border-destructive";
                }
                return (
                  <button key={i} onClick={() => submitAnswer(i)} disabled={answered !== null}
                    className={`w-full ${style} rounded-2xl p-3 text-left flex items-center gap-3`}>
                    <span className="w-7 h-7 rounded-full bg-muted flex items-center justify-center font-display font-black text-xs">{String.fromCharCode(65 + i)}</span>
                    <span className="font-semibold text-sm">{opt}</span>
                  </button>
                );
              })}
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto">
        <header className="sticky top-0 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <Swords className="w-5 h-5 text-secondary" />
          <h1 className="font-display font-black text-lg">Battlelar</h1>
        </header>
        <main className="px-4 py-6 space-y-4">
          <button onClick={() => navigate("/friends")} className="w-full bg-gradient-to-r from-secondary to-primary text-primary-foreground rounded-2xl p-5 flex items-center gap-3 shadow-elevated">
            <Users className="w-8 h-8" />
            <div className="text-left flex-1">
              <p className="font-display font-black">Do'st chaqirish</p>
              <p className="text-xs opacity-90 font-semibold">Do'stingizga battle yuboring</p>
            </div>
          </button>

          <div>
            <h3 className="font-display font-black text-sm text-muted-foreground uppercase tracking-wide mb-2">Mening battlelarim</h3>
            {!battles?.length && <p className="text-sm text-muted-foreground font-semibold text-center py-6">Hali battle yo'q</p>}
            <div className="space-y-2">
              {battles?.map((b) => {
                const isChallenger = b.challenger_id === user?.id;
                const myScore = isChallenger ? b.challenger_score : b.opponent_score;
                const oppScore = isChallenger ? b.opponent_score : b.challenger_score;
                const won = b.status === "completed" && b.winner_id === user?.id;
                return (
                  <div key={b.id} className="bg-card rounded-2xl border-2 border-border p-3 flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${b.status === "completed" ? (won ? "bg-primary/20" : "bg-muted") : "bg-accent/20"}`}>
                      {b.status === "completed" ? <Trophy className={`w-5 h-5 ${won ? "text-primary" : "text-muted-foreground"}`} /> : <Clock className="w-5 h-5 text-accent" />}
                    </div>
                    <div className="flex-1">
                      <p className="font-display font-black text-sm">Battle</p>
                      <p className="text-[11px] font-bold text-muted-foreground">{b.status === "completed" ? `${myScore} - ${oppScore}` : "Davom etmoqda"}</p>
                    </div>
                    {b.status !== "completed" && (
                      <button onClick={() => openBattle(b)} className="btn-3d-green px-3 py-1.5 rounded-xl font-display font-black text-xs">
                        O'ynash
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Battles;
