import { useState, useEffect, useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const SpeedMathGame = ({ onBack }: { onBack: () => void }) => {
  const { user } = useAuth();
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [timeLeft, setTimeLeft] = useState(60);
  const [problem, setProblem] = useState({ a: 0, b: 0, op: "+", answer: 0 });
  const [options, setOptions] = useState<number[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [streak, setStreak] = useState(0);

  const generateProblem = useCallback((lvl: number) => {
    const opsByLevel = lvl >= 4 ? ["+", "-", "×", "÷", "²"] : lvl >= 2 ? ["+", "-", "×", "÷"] : ["+", "-", "×"];
    const op = opsByLevel[Math.floor(Math.random() * opsByLevel.length)];
    const max = 10 + lvl * 10;
    let a = Math.floor(Math.random() * max) + 1;
    let b = Math.floor(Math.random() * max) + 1;
    let answer: number;
    if (op === "+") answer = a + b;
    else if (op === "-") { if (a < b) [a, b] = [b, a]; answer = a - b; }
    else if (op === "×") answer = a * b;
    else if (op === "÷") { answer = a; a = a * b; }
    else { answer = a * a; b = 0; }

    const wrongAnswers = new Set<number>();
    const spread = Math.max(5, lvl * 3);
    while (wrongAnswers.size < 3) {
      const wrong = answer + Math.floor(Math.random() * spread * 2) - spread;
      if (wrong !== answer && wrong >= 0) wrongAnswers.add(wrong);
    }
    const allOptions = [answer, ...wrongAnswers].sort(() => Math.random() - 0.5);
    setProblem({ a, b, op, answer });
    setOptions(allOptions);
    setFeedback(null);
  }, []);

  useEffect(() => { generateProblem(1); }, [generateProblem]);

  useEffect(() => {
    if (gameOver || timeLeft <= 0) {
      setGameOver(true);
      if (user && score > 0) {
        supabase.from("game_scores").insert({
          user_id: user.id, game_type: "speed-math", score, level_reached: level, time_spent_seconds: 60,
        });
      }
      return;
    }
    const t = setTimeout(() => setTimeLeft(tl => tl - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, gameOver, user, score, level]);

  const handleAnswer = (ans: number) => {
    if (gameOver) return;
    if (ans === problem.answer) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      const newScore = score + 10 * level + (newStreak >= 5 ? 5 : 0);
      setScore(newScore);
      setFeedback("correct");
      if (newStreak > 0 && newStreak % 5 === 0) {
        setLevel(l => Math.min(5, l + 1));
        setTimeLeft(t => t + 5);
      }
      setTimeout(() => generateProblem(Math.min(5, level + (newStreak % 5 === 0 ? 1 : 0))), 250);
    } else {
      setStreak(0);
      setFeedback("wrong");
      setTimeout(() => generateProblem(level), 350);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center justify-between">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display font-black text-lg">⚡ Tezkor hisob</h1>
          <span className={`font-display font-black text-lg ${timeLeft <= 10 ? "text-destructive animate-pulse" : "text-primary"}`}>
            {timeLeft}s
          </span>
        </header>

        <main className="px-4 py-8">
          {!gameOver ? (
            <>
              <div className="flex justify-between items-center mb-6">
                <span className="font-display font-black text-sm text-accent">Ball: {score}</span>
                <span className="font-display font-black text-xs text-secondary">Lvl {level} • 🔥{streak}</span>
              </div>

              <div className={`bg-card rounded-3xl border-2 border-border p-8 text-center shadow-elevated mb-6 transition-colors ${
                feedback === "correct" ? "border-primary bg-primary/5" : feedback === "wrong" ? "border-destructive bg-destructive/5" : ""
              }`}>
                <span className="font-display font-black text-4xl text-foreground">
                  {problem.a} {problem.op} {problem.b} = ?
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {options.map((opt, i) => (
                  <button
                    key={i}
                    onClick={() => handleAnswer(opt)}
                    className="h-16 bg-card rounded-2xl border-2 border-border shadow-[0_3px_0_0_hsl(220_13%_82%)] font-display font-black text-xl text-foreground hover:shadow-none hover:translate-y-[3px] active:shadow-none active:translate-y-[3px] transition-all"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-12 animate-bounce-in">
              <span className="text-6xl">🏆</span>
              <h2 className="font-display font-black text-2xl text-foreground mt-4">Vaqt tugadi!</h2>
              <div className="font-display font-black text-4xl text-accent mt-2">{score} ball</div>
              <button
                onClick={() => { setScore(0); setTimeLeft(60); setLevel(1); setStreak(0); setGameOver(false); generateProblem(1); }}
                className="mt-6 btn-3d-green px-8 py-3 rounded-2xl font-display font-black text-sm"
              >
                Qayta o'ynash
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default SpeedMathGame;
