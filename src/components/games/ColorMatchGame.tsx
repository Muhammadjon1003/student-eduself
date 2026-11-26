import { useState, useEffect, useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const COLORS = [
  { name: "Qizil", cls: "bg-red-500" },
  { name: "Yashil", cls: "bg-green-500" },
  { name: "Ko'k", cls: "bg-blue-500" },
  { name: "Sariq", cls: "bg-yellow-500" },
  { name: "Binafsha", cls: "bg-purple-500" },
  { name: "Pushti", cls: "bg-pink-500" },
];

const ColorMatchGame = ({ onBack }: { onBack: () => void }) => {
  const { user } = useAuth();
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [timeLeft, setTimeLeft] = useState(45);
  const [over, setOver] = useState(false);
  const [target, setTarget] = useState({ wordIdx: 0, colorIdx: 0 });
  const [options, setOptions] = useState<number[]>([]);

  const next = useCallback((lvl: number) => {
    const pool = Math.min(COLORS.length, 3 + lvl);
    const word = Math.floor(Math.random() * pool);
    const color = Math.floor(Math.random() * pool);
    setTarget({ wordIdx: word, colorIdx: color });
    const opts = new Set<number>([color]);
    while (opts.size < 4) opts.add(Math.floor(Math.random() * pool));
    setOptions(Array.from(opts).sort(() => Math.random() - 0.5));
  }, []);

  useEffect(() => { next(1); }, [next]);

  useEffect(() => {
    if (over || timeLeft <= 0) {
      setOver(true);
      if (user && score > 0) supabase.from("game_scores").insert({ user_id: user.id, game_type: "color-match", score, level_reached: level, time_spent_seconds: 45 });
      return;
    }
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, over, user, score, level]);

  const pick = (idx: number) => {
    if (over) return;
    if (idx === target.colorIdx) {
      const ns = score + 10 * level;
      setScore(ns);
      if (ns > 0 && ns % 60 === 0) setLevel(l => Math.min(5, l + 1));
      next(level);
    } else {
      setTimeLeft(t => Math.max(0, t - 3));
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center justify-between">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="font-display font-black text-lg">🎨 Rang mosligi</h1>
          <span className={`font-display font-black text-lg ${timeLeft <= 10 ? "text-destructive animate-pulse" : "text-primary"}`}>{timeLeft}s</span>
        </header>

        <main className="px-4 py-8">
          {!over ? (
            <>
              <div className="flex justify-between items-center mb-6">
                <span className="font-display font-black text-sm text-accent">Ball: {score}</span>
                <span className="font-display font-black text-xs text-secondary">Lvl {level}</span>
              </div>
              <p className="text-center text-xs font-bold text-muted-foreground mb-2">So'z rangini tanlang (matnga emas!)</p>
              <div className="bg-card rounded-3xl border-2 border-border p-10 text-center shadow-elevated mb-6">
                <span className={`font-display font-black text-5xl ${COLORS[target.colorIdx].cls.replace("bg-", "text-")}`}>
                  {COLORS[target.wordIdx].name}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {options.map((idx) => (
                  <button key={idx} onClick={() => pick(idx)}
                    className={`h-16 ${COLORS[idx].cls} rounded-2xl shadow-[0_3px_0_0_rgba(0,0,0,0.2)] font-display font-black text-white active:translate-y-[3px] active:shadow-none transition-all`}>
                    {COLORS[idx].name}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-12 animate-bounce-in">
              <span className="text-6xl">🎨</span>
              <h2 className="font-display font-black text-2xl text-foreground mt-4">Tugadi!</h2>
              <div className="font-display font-black text-4xl text-accent mt-2">{score} ball</div>
              <button onClick={() => { setScore(0); setLevel(1); setTimeLeft(45); setOver(false); next(1); }}
                className="mt-6 btn-3d-green px-8 py-3 rounded-2xl font-display font-black text-sm">Qayta o'ynash</button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default ColorMatchGame;
