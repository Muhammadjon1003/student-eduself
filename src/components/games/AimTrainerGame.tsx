import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Target } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface Bubble { id: number; x: number; y: number; r: number; vx: number; vy: number; }

const AimTrainerGame = ({ onBack }: { onBack: () => void }) => {
  const { user } = useAuth();
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [timeLeft, setTimeLeft] = useState(45);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [over, setOver] = useState(false);
  const idRef = useRef(0);

  useEffect(() => {
    if (over || timeLeft <= 0) {
      setOver(true);
      if (user && score > 0) supabase.from("game_scores").insert({ user_id: user.id, game_type: "aim-trainer", score, level_reached: level, time_spent_seconds: 45 });
      return;
    }
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, over, user, score, level]);

  useEffect(() => {
    if (over) return;
    const spawnDelay = Math.max(400, 1200 - level * 150);
    const spawn = setInterval(() => {
      setBubbles(b => {
        if (b.length > 5) return b;
        idRef.current += 1;
        const r = Math.max(28, 60 - level * 5);
        return [...b, {
          id: idRef.current,
          x: Math.random() * (320 - r * 2) + r,
          y: Math.random() * (380 - r * 2) + r,
          r,
          vx: (Math.random() - 0.5) * level,
          vy: (Math.random() - 0.5) * level,
        }];
      });
    }, spawnDelay);
    return () => clearInterval(spawn);
  }, [level, over]);

  useEffect(() => {
    if (over) return;
    const tick = setInterval(() => {
      setBubbles(b => b.map(x => ({
        ...x,
        x: Math.max(x.r, Math.min(320 - x.r, x.x + x.vx)),
        y: Math.max(x.r, Math.min(380 - x.r, x.y + x.vy)),
        vx: (x.x <= x.r || x.x >= 320 - x.r) ? -x.vx : x.vx,
        vy: (x.y <= x.r || x.y >= 380 - x.r) ? -x.vy : x.vy,
      })));
    }, 30);
    return () => clearInterval(tick);
  }, [over]);

  const hit = (id: number) => {
    setBubbles(b => b.filter(x => x.id !== id));
    const ns = score + 10 * level;
    setScore(ns);
    if (ns > 0 && ns % 80 === 0) setLevel(l => Math.min(5, l + 1));
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center justify-between">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="font-display font-black text-lg">🎯 Nishongoh</h1>
          <span className={`font-display font-black text-lg ${timeLeft <= 10 ? "text-destructive animate-pulse" : "text-primary"}`}>{timeLeft}s</span>
        </header>

        <main className="px-4 py-4">
          <div className="flex justify-between items-center mb-3">
            <span className="font-display font-black text-sm text-accent">Ball: {score}</span>
            <span className="font-display font-black text-xs text-secondary">Lvl {level}</span>
          </div>

          {!over ? (
            <div className="relative bg-gradient-to-br from-primary/10 to-secondary/10 rounded-3xl border-2 border-border mx-auto overflow-hidden" style={{ width: 320, height: 380 }}>
              {bubbles.map(b => (
                <button key={b.id} onClick={() => hit(b.id)}
                  className="absolute rounded-full bg-gradient-to-br from-accent to-destructive shadow-elevated active:scale-90 transition-transform flex items-center justify-center"
                  style={{ left: b.x - b.r, top: b.y - b.r, width: b.r * 2, height: b.r * 2 }}>
                  <Target className="w-6 h-6 text-white" />
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 animate-bounce-in">
              <span className="text-6xl">🎯</span>
              <h2 className="font-display font-black text-2xl text-foreground mt-4">Vaqt tugadi!</h2>
              <div className="font-display font-black text-4xl text-accent mt-2">{score} ball</div>
              <button onClick={() => { setScore(0); setLevel(1); setTimeLeft(45); setBubbles([]); setOver(false); }}
                className="mt-6 btn-3d-green px-8 py-3 rounded-2xl font-display font-black text-sm">Qayta o'ynash</button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AimTrainerGame;
