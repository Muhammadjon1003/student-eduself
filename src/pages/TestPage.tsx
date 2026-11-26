import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Clock, Heart, Sparkles, Trophy, Gem, Swords, User as UserIcon, Zap, Skull, Plus } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import QuestionRenderer, { AnyQuestion } from "@/components/QuestionRenderer";

type Question = AnyQuestion;

const TestPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const subjectId = searchParams.get("subject");
  const topicName = searchParams.get("topic") || undefined;
  const topicId = searchParams.get("topicId") || undefined;
  const customTopic = searchParams.get("custom") || undefined;
  const isPlacement = searchParams.get("placement") === "1";
  const { user, profile, loseHeart, awardXP, refillHeartsWithGems } = useAuth();
  const { toast } = useToast();

  const [subjectName, setSubjectName] = useState<string>("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [startTime] = useState(Date.now());
  const [difficulty, setDifficulty] = useState(1);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [outOfHearts, setOutOfHearts] = useState(false);
  const [showBattleDialog, setShowBattleDialog] = useState(true);
  const [friends, setFriends] = useState<any[]>([]);
  const [invitingId, setInvitingId] = useState<string | null>(null);
  const [soloMode, setSoloMode] = useState(false);
  // Gamification
  const [bonusPoints, setBonusPoints] = useState(0); // speed/streak bonus XP
  const [streak, setStreak] = useState(0); // consecutive correct
  const [bestStreak, setBestStreak] = useState(0);
  const [survivalMode, setSurvivalMode] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [powerups, setPowerups] = useState({ fifty: 1, time: 1, skip: 1 });
  const [extraTime, setExtraTime] = useState(0);
  const [lastResult, setLastResult] = useState<"correct" | "wrong" | null>(null);

  const generateQuestions = useCallback(async (diff: number) => {
    setGenerating(true);
    const sourceText = searchParams.get("source") === "1" ? sessionStorage.getItem("custom-source-text") || undefined : undefined;
    const { data, error } = await supabase.functions.invoke("generate-questions", {
      body: {
        language: (typeof localStorage!=="undefined" && localStorage.getItem("eduself-lang")) || "uz", subject: customTopic || subjectName || "Umumiy bilim",
        topic: topicName,
        difficulty: diff,
        count: 8,
        ...(sourceText ? { source_text: sourceText } : {}),
      },
    });
    setGenerating(false);
    if (error || !data?.questions?.length) {
      let detail = error?.message || "Iltimos qaytadan urinib ko'ring";
      if (error && (error as any).context?.json) {
        try {
          const errJson = await (error as any).context.json();
          detail = errJson?.error || errJson?.details || detail;
        } catch {}
      }
      toast({
        title: "AI savollar yaratolmadi",
        description: detail,
        variant: "destructive",
      });
      navigate("/");
      return null;
    }
    return data.questions as Question[];
  }, [subjectName, topicName, customTopic, toast, navigate]);

  useEffect(() => {
    const init = async () => {
      if (!user) { navigate("/auth"); return; }
      if (profile && profile.hearts <= 0) {
        setOutOfHearts(true);
        setLoading(false);
        return;
      }

      let nameFromDb = "";
      if (subjectId) {
        const { data: subj } = await supabase.from("subjects").select("name").eq("id", subjectId).single();
        nameFromDb = subj?.name || "";
        setSubjectName(nameFromDb);
      }

      // Load friends for battle invitation
      const { data: fr } = await supabase
        .from("friendships")
        .select("user_id, friend_id, status")
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`)
        .eq("status", "accepted");
      const friendIds = (fr || []).map((f: any) => f.user_id === user.id ? f.friend_id : f.user_id);
      if (friendIds.length) {
        const { data: profs } = await (supabase as any)
          .from("public_profiles")
          .select("user_id, display_name, avatar_url, level")
          .in("user_id", friendIds);
        setFriends((profs || []) as Array<{ user_id: string; display_name: string | null; avatar_url: string | null; level: number }>);
      }

      setLoading(false);

      // Auto-start placement test
      if (isPlacement) {
        setTimeout(() => startSolo(), 100);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const startSolo = async () => {
    // Charge 1 coin (Pro users pay 0). Placement tests are free.
    if (!isPlacement) {
      const { data: charge } = await (supabase as any).rpc("charge_feature", { _feature: "test_start" });
      if (!charge?.ok) {
        toast({
          title: "Coin yetarli emas",
          description: `Test boshlash uchun ${charge?.needed ?? 1} coin kerak. Sizda ${charge?.coins ?? 0} coin.`,
          variant: "destructive",
        });
        return;
      }
    }
    setShowBattleDialog(false);
    setSoloMode(true);
    setLoading(true);
    const startDiff = Math.min(5, Math.max(1, Math.floor((profile?.level || 1) / 3) + 1));
    setDifficulty(startDiff);
    const qs = await generateQuestionsInline(startDiff, customTopic || subjectName || "Umumiy bilim");
    if (!qs) return;
    setQuestions(qs);
    const { data: session } = await supabase.from("test_sessions").insert({
      user_id: user!.id,
      subject_id: subjectId,
      session_type: "practice",
      total_questions: qs.length,
      difficulty_level: startDiff,
    }).select().single();
    setSessionId(session?.id || null);
    setLoading(false);
  };

  const inviteFriend = async (friendUserId: string) => {
    if (!user) return;
    setInvitingId(friendUserId);
    const startDiff = Math.min(5, Math.max(1, Math.floor((profile?.level || 1) / 3) + 1));
    const qs = await generateQuestionsInline(startDiff, customTopic || subjectName || "Umumiy bilim");
    if (!qs) { setInvitingId(null); return; }

    const { data: battle, error } = await supabase.from("battles").insert({
      challenger_id: user.id,
      opponent_id: friendUserId,
      subject_id: subjectId,
      status: "pending",
      questions: qs as any,
    }).select().single();

    if (error || !battle) {
      toast({ title: "Xato", description: "Taklif yuborilmadi", variant: "destructive" });
      setInvitingId(null);
      return;
    }

    await supabase.rpc("send_battle_invite", {
      _friend_id: friendUserId,
      _battle_id: battle.id,
      _topic_name: topicName || subjectName,
    });

    toast({ title: "Taklif yuborildi! ⚔️", description: "Do'stingiz qabul qilishini kuting" });
    setInvitingId(null);
    navigate("/battles");
  };

  // inline version that doesn't depend on subjectName state being set
  const generateQuestionsInline = async (diff: number, subj: string): Promise<Question[] | null> => {
    setGenerating(true);
    const { data, error } = await supabase.functions.invoke("generate-questions", {
      body: { language: (typeof localStorage!=="undefined" && localStorage.getItem("eduself-lang")) || "uz", subject: subj, topic: topicName, difficulty: diff, count: 8 },
    });
    setGenerating(false);
    if (error || !data?.questions?.length) {
      toast({ title: "AI savollar yaratolmadi", description: error?.message || "Qaytadan urinib ko'ring", variant: "destructive" });
      navigate("/");
      return null;
    }
    return data.questions;
  };

  useEffect(() => {
    if (loading || finished) return;
    const t = setInterval(() => setTimeLeft(Math.floor((Date.now() - startTime) / 1000)), 1000);
    return () => clearInterval(t);
  }, [loading, finished, startTime]);

  const handleAnswered = async ({ correct, userAnswer, timeMs }: { correct: boolean; userAnswer: string; timeMs: number }) => {
    const q = questions[currentIdx];
    setLastResult(correct ? "correct" : "wrong");

    if (correct) {
      setCorrectCount((c) => c + 1);
      const newStreak = streak + 1;
      setStreak(newStreak);
      setBestStreak((b) => Math.max(b, newStreak));
      // Speed bonus: faster = more
      const timeLimit = (q.time_limit || 20) * 1000;
      const speedRatio = Math.max(0, 1 - timeMs / timeLimit);
      const speedBonus = Math.round(speedRatio * 5);
      // Streak multiplier: every 3 in a row = +5
      const streakBonus = Math.floor(newStreak / 3) * 5;
      // Boss bonus
      const bossBonus = q.is_boss ? 25 : 0;
      setBonusPoints((p) => p + speedBonus + streakBonus + bossBonus);
    } else {
      setStreak(0);
      const updated = await loseHeart();
      if (survivalMode) {
        setGameOver(true);
      }
      if (updated && updated.hearts <= 0) {
        toast({ title: "Yuraklar tugadi! 💔", variant: "destructive" });
      }
    }

    if (sessionId) {
      await supabase.from("test_answers").insert({
        session_id: sessionId,
        question_id: q.id.startsWith("ai-") ? null as any : q.id,
        user_answer: userAnswer,
        is_correct: correct,
      } as any);
    }
  };

  const usePowerup = (kind: "fifty" | "time" | "skip") => {
    if (powerups[kind] <= 0) return;
    setPowerups((p) => ({ ...p, [kind]: p[kind] - 1 }));
    if (kind === "time") setExtraTime((t) => t + 10);
    if (kind === "skip") {
      // just advance
      setLastResult(null);
      if (currentIdx + 1 >= questions.length) finish();
      else setCurrentIdx((i) => i + 1);
    }
  };

  const finish = async () => {
    const score = (correctCount / questions.length) * 100;
    const timeSpent = Math.floor((Date.now() - startTime) / 1000);
    const xpEarned = correctCount * 10 + (score >= 80 ? 20 : 0) + bonusPoints + (bestStreak >= 5 ? 15 : 0);

    // Save placement and exit early
    if (isPlacement && user && subjectId) {
      const level = score >= 85 ? 5 : score >= 65 ? 4 : score >= 45 ? 3 : score >= 25 ? 2 : 1;
      await (supabase as any).from("subject_placements").upsert({
        user_id: user.id, subject_id: subjectId, level, score,
      }, { onConflict: "user_id,subject_id" });
      if (xpEarned > 0) await awardXP(xpEarned);
      toast({ title: `📊 Darajangiz: ${level}/5`, description: "AI shaxsiy o'quv reja tayyorlamoqda..." });
      navigate(`/subjects/${subjectId}`, { replace: true });
      return;
    }

    if (sessionId) {
      await supabase.from("test_sessions").update({
        correct_answers: correctCount,
        score,
        time_spent_seconds: timeSpent,
        completed_at: new Date().toISOString(),
      }).eq("id", sessionId);
    }

    if (xpEarned > 0) await awardXP(xpEarned);

    // Save lesson progress per topic
    if (topicId && user) {
      const stars = score >= 90 ? 3 : score >= 70 ? 2 : score >= 50 ? 1 : 0;
      const status = score >= 50 ? "completed" : "in_progress";
      const { data: existing } = await supabase.from("lesson_progress").select("*")
        .eq("user_id", user.id).eq("topic_id", topicId).maybeSingle();
      if (existing) {
        if (score > Number(existing.best_score)) {
          await supabase.from("lesson_progress").update({
            best_score: score, stars: Math.max(existing.stars, stars),
            status: status === "completed" ? "completed" : existing.status,
            completed_at: status === "completed" ? new Date().toISOString() : existing.completed_at,
          }).eq("id", existing.id);
        }
      } else {
        await supabase.from("lesson_progress").insert({
          user_id: user.id, topic_id: topicId, status, best_score: score, stars,
          completed_at: status === "completed" ? new Date().toISOString() : null,
        });
      }
    }

    // Load per-subject leaderboard
    if (subjectId) {
      const { data } = await supabase
        .from("test_sessions")
        .select("user_id, score, profiles!inner(display_name, avatar_url)")
        .eq("subject_id", subjectId)
        .not("completed_at", "is", null)
        .order("score", { ascending: false })
        .limit(10);
      setLeaderboard(data || []);
    }

    setFinished(true);
  };

  const nextQuestion = async () => {
    setLastResult(null);
    setExtraTime(0);
    if (gameOver) { await finish(); return; }
    if (currentIdx + 1 >= questions.length) { await finish(); return; }
    setCurrentIdx((i) => i + 1);
  };

  const continueAdaptive = async () => {
    const acc = correctCount / Math.max(1, currentIdx + 1);
    const newDiff = acc >= 0.7 ? Math.min(5, difficulty + 1) : acc < 0.4 ? Math.max(1, difficulty - 1) : difficulty;
    setDifficulty(newDiff);
    const qs = await generateQuestionsInline(newDiff, customTopic || subjectName || "Umumiy bilim");
    if (!qs) return;
    setQuestions(qs);
    setCurrentIdx(0);
    setCorrectCount(0);
    setBonusPoints(0);
    setStreak(0);
    setGameOver(false);
    setFinished(false);
    setLeaderboard([]);
  };

  const handleRefillHearts = async () => {
    const r = await refillHeartsWithGems();
    if (!r.success) {
      toast({ title: "Gem yetarli emas", description: "Sizda 50 gem bo'lishi kerak", variant: "destructive" });
      return;
    }
    toast({ title: "Yuraklar tiklandi! ❤️" });
    setOutOfHearts(false);
    window.location.reload();
  };

  if (outOfHearts) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-card rounded-3xl border-2 border-border p-8 text-center shadow-elevated">
          <span className="text-6xl">💔</span>
          <h2 className="font-display font-black text-2xl text-foreground mt-4">Yuraklar tugadi</h2>
          <p className="text-sm text-muted-foreground font-semibold mt-2">
            Yuraklar har 30 daqiqada tiklanadi yoki 50 gem bilan to'liq tiklang
          </p>
          <div className="mt-6 space-y-2">
            <button onClick={handleRefillHearts} className="w-full btn-3d-purple px-4 py-3 rounded-2xl font-display font-black text-sm flex items-center justify-center gap-2">
              <Gem className="w-4 h-4" /> 50 Gem bilan to'ldirish
            </button>
            <button onClick={() => navigate("/")} className="w-full btn-3d-gray px-4 py-3 rounded-2xl font-display font-black text-sm">
              Bosh sahifaga
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (showBattleDialog && !soloMode && !loading && !isPlacement) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-card rounded-3xl border-2 border-border p-6 shadow-elevated">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 mb-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="text-center mb-5">
            <span className="text-5xl">⚔️</span>
            <h2 className="font-display font-black text-xl mt-2">Qanday boshlaymiz?</h2>
            <p className="text-xs text-muted-foreground font-semibold mt-1">
              {topicName || customTopic || subjectName} • AI savollari
            </p>
          </div>

          <button onClick={startSolo} className="w-full btn-3d-green px-4 py-3 rounded-2xl font-display font-black text-sm mb-2 flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4" /> Yakka o'zim boshlash
          </button>
          <button onClick={() => { setSurvivalMode(true); startSolo(); }} className="w-full btn-3d-purple px-4 py-3 rounded-2xl font-display font-black text-sm mb-4 flex items-center justify-center gap-2">
            <Skull className="w-4 h-4" /> Survival (1 xato = oxir)
          </button>

          <div className="border-t-2 border-border pt-4">
            <div className="flex items-center gap-2 mb-3">
              <Swords className="w-4 h-4 text-secondary" />
              <h3 className="font-display font-black text-sm">Do'st bilan battle</h3>
            </div>
            {friends.length === 0 ? (
              <div className="text-center py-4 bg-muted/40 rounded-2xl">
                <p className="text-xs font-semibold text-muted-foreground mb-2">Hozircha do'stlaringiz yo'q</p>
                <button onClick={() => navigate("/friends")} className="text-xs font-extrabold text-primary">
                  Do'st qo'shish →
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {friends.map((f) => (
                  <button key={f.user_id} onClick={() => inviteFriend(f.user_id)}
                    disabled={!!invitingId}
                    className="w-full flex items-center gap-3 p-3 rounded-2xl bg-muted/40 hover:bg-muted/70 transition-colors disabled:opacity-50">
                    <div className="w-10 h-10 rounded-full bg-secondary/20 flex items-center justify-center">
                      {f.avatar_url ? (
                        <img src={f.avatar_url} alt="" className="w-full h-full rounded-full object-cover" />
                      ) : (
                        <UserIcon className="w-5 h-5 text-secondary" />
                      )}
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-display font-black text-sm">{f.display_name || "User"}</p>
                      <p className="text-xs text-muted-foreground font-semibold">Lvl {f.level}</p>
                    </div>
                    {invitingId === f.user_id ? (
                      <span className="text-xs font-bold text-primary">Yuborilmoqda...</span>
                    ) : (
                      <Swords className="w-4 h-4 text-secondary" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (loading || generating) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center">
          <Sparkles className="w-12 h-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="font-display font-black text-foreground">AI savollar yaratmoqda...</p>
          <p className="text-xs text-muted-foreground font-semibold mt-1">Bir necha soniya kuting</p>
        </div>
      </div>
    );
  }

  if (finished) {
    const score = (correctCount / questions.length) * 100;
    return (
      <div className="min-h-screen bg-background p-4 py-8">
        <div className="w-full max-w-md mx-auto bg-card rounded-3xl border-2 border-border p-6 text-center shadow-elevated">
          <span className="text-6xl">{score >= 80 ? "🏆" : score >= 50 ? "👍" : "📚"}</span>
          <h2 className="font-display font-black text-2xl text-foreground mt-3">Test tugadi!</h2>
          <div className="mt-3">
            <div className="font-display font-black text-4xl text-primary">{score.toFixed(0)}%</div>
            <p className="text-sm text-muted-foreground font-semibold">{correctCount}/{questions.length} to'g'ri • +{correctCount * 10 + (score >= 80 ? 20 : 0)} XP</p>
            <p className="text-xs text-muted-foreground font-semibold">⏱ {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}</p>
          </div>

          {/* Per-test Leaderboard */}
          {leaderboard.length > 0 && (
            <div className="mt-5 text-left">
              <div className="flex items-center gap-2 mb-2">
                <Trophy className="w-4 h-4 text-accent" />
                <h3 className="font-display font-black text-sm">Reyting (bu fan bo'yicha)</h3>
              </div>
              <div className="space-y-1.5">
                {leaderboard.slice(0, 5).map((row: any, i) => (
                  <div key={i} className={`flex items-center gap-2 p-2 rounded-xl text-xs ${row.user_id === user?.id ? "bg-primary/10 border border-primary/30" : "bg-muted/40"}`}>
                    <span className="font-display font-black w-5">{i + 1}</span>
                    <span className="flex-1 font-bold truncate">{row.profiles?.display_name || "Foydalanuvchi"}</span>
                    <span className="font-extrabold text-primary">{Number(row.score).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 mt-6">
            <button onClick={() => navigate("/")} className="flex-1 btn-3d-gray px-3 py-3 rounded-2xl font-display font-black text-xs">
              Chiqish
            </button>
            <button onClick={continueAdaptive} className="flex-1 btn-3d-green px-3 py-3 rounded-2xl font-display font-black text-xs">
              Davom etish (qiyinroq)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const q = questions[currentIdx];

  if (!q) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center">
          <Sparkles className="w-12 h-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="font-display font-black text-foreground">Tayyorlanmoqda...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            <button onClick={() => navigate("/")} className="p-2 rounded-xl hover:bg-muted/60">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              {survivalMode && <Skull className="w-4 h-4 text-destructive" />}
              <div className="flex items-center gap-1">
                <Heart className="w-4 h-4 text-destructive fill-destructive" />
                <span className="font-display font-black text-sm text-destructive">{profile?.hearts ?? 0}</span>
              </div>
              <div className="flex items-center gap-1">
                <Zap className="w-4 h-4 text-accent" />
                <span className="font-display font-black text-sm text-accent">{streak}x</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="font-display font-black text-sm text-muted-foreground">
                  {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
                </span>
              </div>
            </div>
          </div>
          <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }} />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-xs font-bold text-muted-foreground">{currentIdx + 1}/{questions.length} • {"⭐".repeat(difficulty)}</span>
            <span className="text-xs font-bold text-primary">{correctCount} ✓ • +{bonusPoints} bonus</span>
          </div>
        </header>

        <main className="px-4 py-6">
          {gameOver ? (
            <div className="bg-card rounded-3xl border-2 border-destructive p-6 text-center">
              <span className="text-6xl">💀</span>
              <h3 className="font-display font-black text-xl mt-3">Survival tugadi</h3>
              <p className="text-sm text-muted-foreground font-semibold mt-1">Eng yaxshi streak: {bestStreak}</p>
              <button onClick={finish} className="mt-5 w-full btn-3d-green h-12 rounded-2xl font-display font-black text-sm">
                Natijani ko'rish
              </button>
            </div>
          ) : (
            <>
              <QuestionRenderer
                key={q.id}
                question={q}
                onAnswered={handleAnswered}
                onNext={nextQuestion}
                fiftyFiftyActive={powerups.fifty > 0}
                consumeFiftyFifty={() => setPowerups((p) => ({ ...p, fifty: p.fifty - 1 }))}
                onSkip={powerups.skip > 0 ? () => usePowerup("skip") : undefined}
                extraTime={extraTime}
              />
              {/* Power-ups bar */}
              {lastResult === null && (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <button onClick={() => usePowerup("fifty")} disabled={powerups.fifty <= 0 || q.type !== "mcq"}
                    className="bg-card border-2 border-border rounded-2xl p-2 disabled:opacity-30 flex flex-col items-center">
                    <span className="text-base">🎯</span>
                    <span className="text-[10px] font-display font-black">50/50 ({powerups.fifty})</span>
                  </button>
                  <button onClick={() => usePowerup("time")} disabled={powerups.time <= 0}
                    className="bg-card border-2 border-border rounded-2xl p-2 disabled:opacity-30 flex flex-col items-center">
                    <Plus className="w-4 h-4" />
                    <span className="text-[10px] font-display font-black">+10s ({powerups.time})</span>
                  </button>
                  <button onClick={() => usePowerup("skip")} disabled={powerups.skip <= 0}
                    className="bg-card border-2 border-border rounded-2xl p-2 disabled:opacity-30 flex flex-col items-center">
                    <span className="text-base">⏭</span>
                    <span className="text-[10px] font-display font-black">Skip ({powerups.skip})</span>
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default TestPage;
