import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Sparkles, Clock } from "lucide-react";
import PageLoader from "@/components/PageLoader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface Props { onBack: () => void }
interface Q { question: string; options: string[]; correct_index: number }

const TIME_PER_Q = 15;

const TriviaQuizGame = ({ onBack }: Props) => {
  const { user, awardXP } = useAuth();
  const { toast } = useToast();
  const [questions, setQuestions] = useState<Q[]>([]);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [time, setTime] = useState(TIME_PER_Q);
  const [answered, setAnswered] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.functions.invoke("generate-questions", {
        body: { language: (typeof localStorage!=="undefined" && localStorage.getItem("eduself-lang")) || "uz", subject: "Umumiy bilim (qiziqarli)", difficulty: 2, count: 10, mcq_only: true },
      });
      if (error || !data?.questions?.length) { toast({ title: "Yuklab olinmadi", variant: "destructive" }); onBack(); return; }
      setQuestions(data.questions.map((q: any) => ({ question: q.question_text, options: q.options, correct_index: Number(q.correct_answer) })));
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (loading || done || answered !== null) return;
    if (time <= 0) { handleAnswer(-1); return; }
    const t = setTimeout(() => setTime((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [time, loading, done, answered]);

  useEffect(() => { if (!loading) setTime(TIME_PER_Q); }, [idx, loading]);

  const handleAnswer = (i: number) => {
    if (answered !== null) return;
    setAnswered(i);
    const correct = i === questions[idx].correct_index;
    if (correct) setScore((s) => s + Math.max(1, Math.floor(time / 2) + 5));
    setTimeout(() => {
      if (idx + 1 >= questions.length) finish();
      else { setIdx((x) => x + 1); setAnswered(null); }
    }, 1100);
  };

  const finish = async () => {
    setDone(true);
    if (user) {
      await supabase.from("game_scores").insert({
        user_id: user.id, game_type: "trivia", score,
        time_spent_seconds: Math.floor((Date.now() - startedAt.current) / 1000),
        level_reached: questions.length,
      });
      if (score > 0) await awardXP(Math.floor(score / 3));
    }
    toast({ title: "O'yin tugadi", description: `Ball: ${score}` });
  };

  if (loading) return <PageLoader text="Savollar yuklanmoqda..." />;

  if (done) return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="bg-card rounded-3xl border-2 border-border p-8 text-center max-w-md w-full shadow-elevated">
        <span className="text-6xl">🧠</span>
        <h2 className="font-display font-black text-2xl mt-4">Yakun</h2>
        <p className="font-display font-black text-4xl text-primary mt-2">{score} ball</p>
        <button onClick={onBack} className="mt-6 w-full btn-3d-green h-12 rounded-2xl font-display font-black">Chiqish</button>
      </div>
    </div>
  );

  const q = questions[idx];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="font-display font-black text-lg flex-1">Trivia Quiz</h1>
        <div className="flex items-center gap-1"><Clock className="w-4 h-4 text-accent" /><span className="font-display font-black text-sm text-accent">{time}s</span></div>
      </header>
      <main className="px-4 py-6 max-w-md mx-auto">
        <div className="flex justify-between mb-3">
          <span className="text-xs font-bold text-muted-foreground">{idx + 1}/{questions.length}</span>
          <span className="text-xs font-bold text-primary">{score} ball</span>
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
              <button key={i} onClick={() => handleAnswer(i)} disabled={answered !== null}
                className={`w-full ${style} rounded-2xl p-3 text-left flex items-center gap-3`}>
                <span className="w-7 h-7 rounded-full bg-muted flex items-center justify-center font-display font-black text-xs">{String.fromCharCode(65 + i)}</span>
                <span className="font-semibold text-sm">{opt}</span>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default TriviaQuizGame;
