import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Clock, Loader2, CheckCircle, XCircle, Trophy } from "lucide-react";
import PageLoader from "../PageLoader";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface MockRunnerConfig {
  title: string;
  subtitle: string;
  subject: string;
  topic?: string;
  count: number;
  minutes: number;
  difficulty: number;
  style: string;
  language?: "uz" | "en";
}

interface MCQ {
  id: string;
  question_text: string;
  options: string[];
  correct_index: number;
  explanation?: string;
}

const MockRunner = ({ config, backTo = "/mock" }: { config: MockRunnerConfig; backTo?: string }) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [questions, setQuestions] = useState<MCQ[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(config.minutes * 60);
  const [submitted, setSubmitted] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        // Charge coins for mock exam (5 coins, Pro free)
        const { data: charge } = await (supabase as any).rpc("charge_feature", { _feature: "mock_start" });
        if (!charge?.ok) {
          toast({
            title: "Coin yetarli emas",
            description: `Mock imtihon uchun ${charge?.needed ?? 5} coin kerak. Sizda ${charge?.coins ?? 0} coin.`,
            variant: "destructive",
          });
          navigate(backTo);
          return;
        }
        const targetCount = config.count;
        const chunkSize = 20;
        const chunks: number[] = [];
        for (let rem = targetCount; rem > 0; rem -= chunkSize) {
          chunks.push(Math.min(chunkSize, rem));
        }

        const lang = config.language || (typeof localStorage !== "undefined" && localStorage.getItem("eduself-lang")) || "uz";
        const allQuestions: MCQ[] = [];
        let lastErrMsg = "";

        for (const chunkCount of chunks) {
          if (cancelled) return;
          const { data, error } = await supabase.functions.invoke("generate-questions", {
            body: {
              subject: config.subject,
              topic: config.topic,
              difficulty: config.difficulty,
              count: chunkCount,
              mcq_only: true,
              skip_explanations: true,
              include_boss: false,
              style: config.style,
              language: lang,
            },
          });
          if (error) {
            try {
              const errJson = await (error as any).context?.json?.();
              lastErrMsg = errJson?.error || errJson?.details || error.message;
            } catch {
              lastErrMsg = error.message;
            }
            break;
          }
          if (data?.questions?.length) {
            allQuestions.push(...(data.questions as MCQ[]));
          }
        }

        if (cancelled) return;
        if (!allQuestions.length) {
          toast({
            title: "AI savollar yaratolmadi",
            description: lastErrMsg || "Qaytadan urinib ko'ring",
            variant: "destructive",
          });
          navigate(backTo);
          return;
        }
        setQuestions(allQuestions);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // timer
  useEffect(() => {
    if (loading || submitted) return;
    if (secondsLeft <= 0) { handleSubmit(); return; }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, loading, submitted]);

  const score = useMemo(() => {
    if (!questions) return { correct: 0, total: 0, percent: 0 };
    let c = 0;
    questions.forEach((q, i) => { if (answers[i] === q.correct_index) c++; });
    return { correct: c, total: questions.length, percent: Math.round((c / questions.length) * 100) };
  }, [submitted, questions]);

  const handleSubmit = async () => {
    if (submitted) return;
    setSubmitted(true);
    if (!questions) return;
    let correct = 0;
    questions.forEach((q, i) => { if (answers[i] === q.correct_index) correct++; });
    const pct = Math.round((correct / questions.length) * 100);
    const xp = Math.max(10, Math.round(pct / 2));
    try {
      const { data: u } = await supabase.auth.getUser();
      if (u?.user) {
        await supabase.from("test_sessions").insert({
          user_id: u.user.id,
          session_type: "mock",
          total_questions: questions.length,
          correct_answers: correct,
          score: pct,
          difficulty_level: config.difficulty,
          time_spent_seconds: Math.floor((Date.now() - startedAt.current) / 1000),
          completed_at: new Date().toISOString(),
        });
        await supabase.rpc("award_xp", { _xp: xp });
      }
    } catch (e) { console.error(e); }
  };

  const fmtTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  if (loading) {
    return (
      <PageLoader
        text={`${config.title} — savollar tayyorlanmoqda...`}
      />
    );
  }

  if (submitted && !reviewing) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto p-4 pb-24">
          <div className="bg-gradient-to-br from-primary to-secondary text-primary-foreground rounded-3xl p-6 text-center mt-6">
            <Trophy className="w-14 h-14 mx-auto mb-2" />
            <h1 className="font-display font-black text-2xl">{config.title}</h1>
            <p className="text-sm font-semibold opacity-90">{config.subtitle}</p>
            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="bg-white/20 rounded-2xl p-3"><p className="text-[10px] font-bold uppercase">To'g'ri</p><p className="font-display font-black text-2xl">{score.correct}/{score.total}</p></div>
              <div className="bg-white/20 rounded-2xl p-3"><p className="text-[10px] font-bold uppercase">Ball</p><p className="font-display font-black text-2xl">{score.percent}%</p></div>
              <div className="bg-white/20 rounded-2xl p-3"><p className="text-[10px] font-bold uppercase">Vaqt</p><p className="font-display font-black text-2xl">{fmtTime(config.minutes * 60 - secondsLeft)}</p></div>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={() => setReviewing(true)} className="flex-1 btn-3d-purple h-12 rounded-2xl font-display font-black text-sm">Javoblarni ko'rish</button>
            <button onClick={() => navigate(backTo)} className="flex-1 btn-3d-green h-12 rounded-2xl font-display font-black text-sm">Yakunlash</button>
          </div>
        </div>
      </div>
    );
  }

  if (submitted && reviewing && questions) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto p-4 pb-24">
          <header className="flex items-center gap-3 mb-4">
            <button onClick={() => setReviewing(false)} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
            <h1 className="font-display font-black text-lg">Tahlil</h1>
          </header>
          <div className="space-y-3">
            {questions.map((q, i) => {
              const userPick = answers[i];
              const ok = userPick === q.correct_index;
              return (
                <div key={q.id} className="bg-card rounded-2xl border-2 border-border p-4">
                  <div className="flex items-start gap-2">
                    {ok ? <CheckCircle className="w-5 h-5 text-primary shrink-0" /> : <XCircle className="w-5 h-5 text-destructive shrink-0" />}
                    <p className="font-display font-black text-sm">{i + 1}. {q.question_text}</p>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {q.options.map((opt, oi) => {
                      const isCorrect = oi === q.correct_index;
                      const isUser = oi === userPick;
                      const cls = isCorrect ? "bg-primary/10 border-primary" : isUser ? "bg-destructive/10 border-destructive" : "border-border";
                      return (
                        <div key={oi} className={`p-2 rounded-xl border-2 text-xs font-semibold ${cls}`}>
                          {String.fromCharCode(65 + oi)}. {opt}
                        </div>
                      );
                    })}
                  </div>
                  {q.explanation && <p className="mt-2 text-xs text-muted-foreground font-semibold">💡 {q.explanation}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (!questions) return null;
  const q = questions[idx];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto pb-24">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => { if (confirm("Imtihondan chiqasizmi?")) navigate(backTo); }} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <p className="text-[10px] font-bold text-muted-foreground uppercase">{config.subtitle}</p>
            <h1 className="font-display font-black text-sm leading-tight">{config.title}</h1>
          </div>
          <div className={`flex items-center gap-1 font-display font-black text-sm ${secondsLeft < 300 ? "text-destructive" : "text-primary"}`}>
            <Clock className="w-4 h-4" /> {fmtTime(secondsLeft)}
          </div>
        </header>

        <div className="px-4 py-3">
          <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground mb-1">
            <span>Savol {idx + 1} / {questions.length}</span>
            <span>{Object.keys(answers).length} javob berildi</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary transition-all" style={{ width: `${((idx + 1) / questions.length) * 100}%` }} />
          </div>
        </div>

        <main className="px-4 space-y-3">
          <div className="bg-card rounded-2xl border-2 border-border p-4">
            <h2 className="font-display font-black text-base">{idx + 1}. {q.question_text}</h2>
          </div>
          <div className="space-y-2">
            {q.options.map((opt, oi) => {
              const picked = answers[idx] === oi;
              return (
                <button key={oi} onClick={() => setAnswers((a) => ({ ...a, [idx]: oi }))}
                  className={`w-full p-3 rounded-2xl text-left flex items-center gap-3 border-2 ${picked ? "bg-primary/10 border-primary" : "bg-card border-border"}`}>
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center font-display font-black text-xs shrink-0 ${picked ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                    {String.fromCharCode(65 + oi)}
                  </span>
                  <span className="font-semibold text-sm flex-1">{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2 pt-2">
            <button onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}
              className="flex-1 btn-3d-gray h-12 rounded-2xl font-display font-black text-sm disabled:opacity-50">← Oldingi</button>
            {idx < questions.length - 1 ? (
              <button onClick={() => setIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="flex-1 btn-3d-purple h-12 rounded-2xl font-display font-black text-sm">Keyingi →</button>
            ) : (
              <button onClick={handleSubmit}
                className="flex-1 btn-3d-green h-12 rounded-2xl font-display font-black text-sm">Yakunlash ✓</button>
            )}
          </div>

          {/* Question grid */}
          <div className="mt-4 grid grid-cols-10 gap-1">
            {questions.map((_, i) => (
              <button key={i} onClick={() => setIdx(i)}
                className={`aspect-square rounded-lg text-[10px] font-display font-black ${i === idx ? "bg-primary text-primary-foreground" : answers[i] !== undefined ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                {i + 1}
              </button>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
};

export default MockRunner;
