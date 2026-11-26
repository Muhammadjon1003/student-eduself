import { useEffect, useState } from "react";
import { ArrowLeft, FunctionSquare } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

type Eq = { text: string; answer: number };

const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const makeEq = (level: number): Eq => {
  // ax + b = c  ->  x = (c-b)/a
  switch (level) {
    case 1: { const a = rand(1, 5), x = rand(1, 9), b = rand(0, 9); return { text: `${a}x + ${b} = ${a * x + b}`, answer: x }; }
    case 2: { const a = rand(2, 8), x = rand(-5, 9), b = rand(-9, 9); return { text: `${a}x ${b >= 0 ? "+ " + b : "- " + (-b)} = ${a * x + b}`, answer: x }; }
    case 3: { const a = rand(2, 9), b = rand(1, 9), x = rand(1, 9); const c = a * x; const d = b * x; return { text: `${a}x - ${d} = ${c} - ${b}x`.replace(`${c}`, `${c}`), answer: x }; }
    case 4: { const x = rand(2, 9); return { text: `x² = ${x * x}`, answer: x }; }
    case 5: { const x = rand(2, 8); const a = rand(2, 5); const b = rand(1, 9); return { text: `${a}x² + ${b} = ${a * x * x + b}`, answer: x }; }
    default: return { text: `x = 1`, answer: 1 };
  }
};

const EquationSolverGame = ({ onBack }: { onBack: () => void }) => {
  const { user } = useAuth();
  const [level, setLevel] = useState(1);
  const [eq, setEq] = useState<Eq>(makeEq(1));
  const [answer, setAnswer] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [time, setTime] = useState(60);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    if (time <= 0) { setPlaying(false); return; }
    const t = setTimeout(() => setTime((p) => p - 1), 1000);
    return () => clearTimeout(t);
  }, [playing, time]);

  useEffect(() => {
    if (!playing && score > 0 && user) {
      supabase.from("game_scores").insert({
        user_id: user.id, game_type: "equation-solver", score, level_reached: level, time_spent_seconds: 60,
      });
    }
  }, [playing]);

  const submit = () => {
    if (Number(answer) === eq.answer) {
      const bonus = Math.floor(streak / 3) * 5;
      setScore((s) => s + 10 * level + bonus);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
    }
    setAnswer("");
    setEq(makeEq(level));
  };

  const start = () => { setScore(0); setStreak(0); setTime(60); setPlaying(true); setEq(makeEq(level)); setAnswer(""); };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <FunctionSquare className="w-5 h-5 text-secondary" />
          <h1 className="font-display font-black text-lg">Tenglama yechish</h1>
        </header>

        <main className="px-4 py-6 space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[1, 2, 3, 4, 5].map((l) => (
              <button key={l} onClick={() => { setLevel(l); setPlaying(false); }}
                className={`px-4 py-2 rounded-2xl border-2 font-display font-black text-xs ${level === l ? "bg-secondary text-white border-transparent" : "bg-card border-border"}`}>
                Level {l}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="bg-card rounded-2xl border-2 border-border p-3 text-center"><div className="text-[10px] font-bold text-muted-foreground">Vaqt</div><div className="font-display font-black text-xl">{time}s</div></div>
            <div className="bg-card rounded-2xl border-2 border-border p-3 text-center"><div className="text-[10px] font-bold text-muted-foreground">Ball</div><div className="font-display font-black text-xl text-primary">{score}</div></div>
            <div className="bg-card rounded-2xl border-2 border-border p-3 text-center"><div className="text-[10px] font-bold text-muted-foreground">Streak</div><div className="font-display font-black text-xl text-accent">🔥{streak}</div></div>
          </div>

          {playing ? (
            <>
              <div className="bg-gradient-to-br from-secondary to-primary text-primary-foreground rounded-3xl p-8 text-center shadow-elevated">
                <p className="text-xs opacity-90 font-bold mb-2">x ni toping</p>
                <p className="font-display font-black text-4xl">{eq.text}</p>
              </div>
              <input type="number" value={answer} onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submit()}
                autoFocus
                placeholder="x = ?"
                className="w-full bg-card rounded-2xl border-2 border-primary p-4 text-center font-display font-black text-2xl focus:outline-none" />
              <button onClick={submit} className="w-full btn-3d-green py-3 rounded-2xl font-display font-black">Tekshirish</button>
            </>
          ) : (
            <button onClick={start} className="w-full btn-3d-green py-4 rounded-2xl font-display font-black">
              {score > 0 ? `Yakuniy ball: ${score} — Qayta` : "Boshlash"}
            </button>
          )}
        </main>
      </div>
    </div>
  );
};

export default EquationSolverGame;
