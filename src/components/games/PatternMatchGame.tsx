import { useState, useEffect, useRef } from "react";
import { ArrowLeft, RotateCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface Props { onBack: () => void }

const SIZE = 4;
const SHOW_MS = 1500;

const PatternMatchGame = ({ onBack }: Props) => {
  const { user, awardXP } = useAuth();
  const { toast } = useToast();
  const [pattern, setPattern] = useState<boolean[]>([]);
  const [userInput, setUserInput] = useState<boolean[]>([]);
  const [phase, setPhase] = useState<"show" | "input" | "result">("show");
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const startedAt = useRef(Date.now());

  const generate = (lv: number) => {
    const cells = SIZE * SIZE;
    const count = Math.min(cells, 3 + lv);
    const p = Array(cells).fill(false);
    let placed = 0;
    while (placed < count) {
      const i = Math.floor(Math.random() * cells);
      if (!p[i]) { p[i] = true; placed++; }
    }
    setPattern(p); setUserInput(Array(cells).fill(false)); setPhase("show");
    setTimeout(() => setPhase("input"), SHOW_MS + lv * 200);
  };

  useEffect(() => { generate(1); }, []);

  const toggle = (i: number) => {
    if (phase !== "input") return;
    setUserInput((u) => { const n = [...u]; n[i] = !n[i]; return n; });
  };

  const submit = () => {
    const correct = pattern.every((v, i) => v === userInput[i]);
    setPhase("result");
    if (correct) {
      const gained = level * 10;
      setScore((s) => s + gained);
      setTimeout(() => { setLevel((l) => l + 1); generate(level + 1); }, 1200);
    } else {
      const finalScore = score;
      if (user) {
        supabase.from("game_scores").insert({
          user_id: user.id, game_type: "pattern", score: finalScore,
          time_spent_seconds: Math.floor((Date.now() - startedAt.current) / 1000),
          level_reached: level,
        });
        if (finalScore > 0) awardXP(Math.floor(finalScore / 5));
        toast({ title: "O'yin tugadi", description: `Daraja: ${level} • Ball: ${finalScore}` });
      }
    }
  };

  const restart = () => { setLevel(1); setScore(0); generate(1); startedAt.current = Date.now(); };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="font-display font-black text-lg flex-1">Pattern Match</h1>
        <span className="font-display font-black text-sm text-primary">Lv.{level} • {score}</span>
      </header>
      <main className="px-4 py-8 max-w-sm mx-auto">
        <p className="text-center text-sm font-bold text-muted-foreground mb-4">
          {phase === "show" ? "Naqshni eslab qoling..." : phase === "input" ? "Naqshni qayta tuzing" : "Tekshirilmoqda..."}
        </p>
        <div className="grid grid-cols-4 gap-2 aspect-square">
          {Array(SIZE * SIZE).fill(0).map((_, i) => {
            const isLit = phase === "show" ? pattern[i] : userInput[i];
            const isWrong = phase === "result" && userInput[i] !== pattern[i];
            const isRight = phase === "result" && userInput[i] === pattern[i] && pattern[i];
            return (
              <button key={i} onClick={() => toggle(i)} disabled={phase !== "input"}
                className={`rounded-xl aspect-square transition-all ${isWrong ? "bg-destructive" : isRight ? "bg-primary" : isLit ? "bg-primary" : "bg-muted hover:bg-muted/80"}`} />
            );
          })}
        </div>
        {phase === "input" && (
          <button onClick={submit} className="mt-6 w-full btn-3d-green h-12 rounded-2xl font-display font-black">Tasdiqlash</button>
        )}
        {phase === "result" && pattern.some((v, i) => v !== userInput[i]) && (
          <button onClick={restart} className="mt-6 w-full btn-3d-purple h-12 rounded-2xl font-display font-black flex items-center justify-center gap-2">
            <RotateCw className="w-4 h-4" /> Qayta boshlash
          </button>
        )}
      </main>
    </div>
  );
};

export default PatternMatchGame;
