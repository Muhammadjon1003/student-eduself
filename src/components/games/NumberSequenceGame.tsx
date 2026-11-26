import { useState, useEffect, useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const NumberSequenceGame = ({ onBack }: { onBack: () => void }) => {
  const { user } = useAuth();
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [sequence, setSequence] = useState<number[]>([]);
  const [missing, setMissing] = useState<{ idx: number; value: number }>({ idx: 0, value: 0 });
  const [options, setOptions] = useState<number[]>([]);
  const [lives, setLives] = useState(3);
  const [over, setOver] = useState(false);

  const gen = useCallback((lvl: number) => {
    const len = 4 + Math.min(lvl, 4);
    const start = Math.floor(Math.random() * 10) + 1;
    const types = lvl >= 3 ? ["arith", "geom", "square", "fib"] : lvl >= 2 ? ["arith", "geom", "square"] : ["arith", "geom"];
    const type = types[Math.floor(Math.random() * types.length)];
    let arr: number[] = [];
    if (type === "arith") {
      const d = Math.floor(Math.random() * (lvl + 2)) + 1;
      for (let i = 0; i < len; i++) arr.push(start + i * d);
    } else if (type === "geom") {
      const r = 2 + Math.floor(Math.random() * Math.min(2, lvl));
      for (let i = 0; i < len; i++) arr.push(start * Math.pow(r, i));
    } else if (type === "square") {
      for (let i = 0; i < len; i++) arr.push((start + i) * (start + i));
    } else {
      arr = [1, 1];
      while (arr.length < len) arr.push(arr[arr.length - 1] + arr[arr.length - 2]);
    }
    const idx = Math.floor(Math.random() * len);
    const value = arr[idx];
    setSequence(arr);
    setMissing({ idx, value });
    const opts = new Set<number>([value]);
    while (opts.size < 4) {
      const off = Math.floor(Math.random() * (value * 0.5 + 5)) - Math.floor(value * 0.25 + 2);
      const o = value + off;
      if (o > 0 && !opts.has(o)) opts.add(o);
    }
    setOptions(Array.from(opts).sort(() => Math.random() - 0.5));
  }, []);

  useEffect(() => { gen(1); }, [gen]);

  const pick = (n: number) => {
    if (over) return;
    if (n === missing.value) {
      const ns = score + 15 * level;
      setScore(ns);
      if (ns > 0 && ns % 90 === 0) setLevel(l => Math.min(5, l + 1));
      gen(level);
    } else {
      const nl = lives - 1;
      setLives(nl);
      if (nl <= 0) {
        setOver(true);
        if (user && score > 0) supabase.from("game_scores").insert({ user_id: user.id, game_type: "number-sequence", score, level_reached: level, time_spent_seconds: 0 });
      }
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center justify-between">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="font-display font-black text-lg">🔢 Ketma-ketlik</h1>
          <span className="font-display font-black text-lg text-destructive">{"❤️".repeat(lives)}</span>
        </header>

        <main className="px-4 py-8">
          {!over ? (
            <>
              <div className="flex justify-between items-center mb-6">
                <span className="font-display font-black text-sm text-accent">Ball: {score}</span>
                <span className="font-display font-black text-xs text-secondary">Lvl {level}</span>
              </div>
              <p className="text-center text-xs font-bold text-muted-foreground mb-2">Yetishmagan raqamni toping</p>
              <div className="bg-card rounded-3xl border-2 border-border p-6 mb-6 shadow-elevated flex flex-wrap justify-center gap-3">
                {sequence.map((n, i) => (
                  <div key={i} className={`min-w-[56px] h-14 px-3 rounded-2xl flex items-center justify-center font-display font-black text-xl ${i === missing.idx ? "bg-primary/20 border-2 border-dashed border-primary text-primary" : "bg-muted text-foreground"}`}>
                    {i === missing.idx ? "?" : n}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {options.map((n, i) => (
                  <button key={i} onClick={() => pick(n)}
                    className="h-16 bg-card rounded-2xl border-2 border-border shadow-[0_3px_0_0_hsl(220_13%_82%)] font-display font-black text-xl text-foreground active:translate-y-[3px] active:shadow-none transition-all">
                    {n}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-12 animate-bounce-in">
              <span className="text-6xl">🔢</span>
              <h2 className="font-display font-black text-2xl text-foreground mt-4">Tugadi!</h2>
              <div className="font-display font-black text-4xl text-accent mt-2">{score} ball</div>
              <button onClick={() => { setScore(0); setLevel(1); setLives(3); setOver(false); gen(1); }}
                className="mt-6 btn-3d-green px-8 py-3 rounded-2xl font-display font-black text-sm">Qayta o'ynash</button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default NumberSequenceGame;
