import { useState, useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const LEVELS = [
  { name: "Oson", duration: 30, spawnMs: 1100, holes: 9 },
  { name: "O'rta", duration: 30, spawnMs: 850, holes: 9 },
  { name: "Qiyin", duration: 30, spawnMs: 650, holes: 12 },
  { name: "Mutaxassis", duration: 30, spawnMs: 500, holes: 12 },
  { name: "Pro", duration: 30, spawnMs: 380, holes: 16 },
];

const WhackAMoleGame = ({ onBack }: { onBack: () => void }) => {
  const { user, awardXP } = useAuth();
  const [level, setLevel] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(LEVELS[0].duration);
  const [active, setActive] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const cfg = LEVELS[level];

  useEffect(() => {
    if (!playing) return;
    if (timeLeft <= 0) {
      setPlaying(false); setOver(true);
      if (user && score > 0) {
        supabase.from("game_scores").insert({ user_id: user.id, game_type: "whack-a-mole", score, level_reached: level + 1, time_spent_seconds: cfg.duration });
        awardXP(Math.floor(score / 2));
      }
      return;
    }
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [playing, timeLeft]);

  useEffect(() => {
    if (!playing) return;
    const i = setInterval(() => setActive(Math.floor(Math.random() * cfg.holes)), cfg.spawnMs);
    return () => clearInterval(i);
  }, [playing, cfg.spawnMs, cfg.holes]);

  const start = () => { setScore(0); setTimeLeft(cfg.duration); setOver(false); setActive(null); setPlaying(true); };
  const hit = (i: number) => { if (i === active) { setScore(s => s + 10 * (level + 1)); setActive(null); } };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center justify-between">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="font-display font-black text-lg">🔨 Mol urish</h1>
          <span className={`font-display font-black text-lg ${timeLeft <= 5 && playing ? "text-destructive animate-pulse" : "text-primary"}`}>{playing ? `${timeLeft}s` : ""}</span>
        </header>
        <main className="px-4 py-4">
          <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
            {LEVELS.map((l, i) => (
              <button key={i} onClick={() => !playing && setLevel(i)} disabled={playing}
                className={`shrink-0 px-3 py-2 rounded-xl text-xs font-extrabold border-2 ${level === i ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}>
                {i + 1}. {l.name}
              </button>
            ))}
          </div>
          <div className="flex justify-between mb-3">
            <span className="font-display font-black text-sm text-accent">Ball: {score}</span>
            <span className="font-display font-black text-xs text-secondary">Lvl {level + 1}</span>
          </div>

          {!playing && !over && (
            <button onClick={start} className="w-full btn-3d-green py-4 rounded-2xl font-display font-black">Boshlash</button>
          )}

          {playing && (
            <div className={`grid gap-2 ${cfg.holes === 16 ? "grid-cols-4" : cfg.holes === 12 ? "grid-cols-4" : "grid-cols-3"}`}>
              {Array.from({ length: cfg.holes }).map((_, i) => (
                <button key={i} onClick={() => hit(i)}
                  className="aspect-square rounded-2xl bg-muted/40 border-2 border-border flex items-center justify-center text-3xl active:scale-95 transition-transform">
                  {active === i ? "🐹" : ""}
                </button>
              ))}
            </div>
          )}

          {over && (
            <div className="text-center py-8 animate-bounce-in">
              <span className="text-6xl">🏁</span>
              <div className="font-display font-black text-4xl text-accent mt-3">{score} ball</div>
              <button onClick={start} className="mt-6 btn-3d-green px-8 py-3 rounded-2xl font-display font-black text-sm">Qayta o'ynash</button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default WhackAMoleGame;
