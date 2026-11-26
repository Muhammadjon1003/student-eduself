import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const SIZE = 15;
const LEVELS = [
  { name: "Sekin", ms: 220 },
  { name: "O'rta", ms: 150 },
  { name: "Tez", ms: 95 },
  { name: "Pro", ms: 65 },
];

type Pt = { x: number; y: number };
const eq = (a: Pt, b: Pt) => a.x === b.x && a.y === b.y;

const SnakeGame = ({ onBack }: { onBack: () => void }) => {
  const { user, awardXP } = useAuth();
  const [level, setLevel] = useState(1);
  const [snake, setSnake] = useState<Pt[]>([{ x: 7, y: 7 }]);
  const [dir, setDir] = useState<Pt>({ x: 1, y: 0 });
  const [food, setFood] = useState<Pt>({ x: 10, y: 7 });
  const [over, setOver] = useState(false);
  const [score, setScore] = useState(0);
  const [playing, setPlaying] = useState(false);
  const dirRef = useRef(dir);
  dirRef.current = dir;

  const newFood = useCallback((sn: Pt[]) => {
    while (true) {
      const f = { x: Math.floor(Math.random() * SIZE), y: Math.floor(Math.random() * SIZE) };
      if (!sn.some(s => eq(s, f))) return f;
    }
  }, []);

  useEffect(() => {
    if (!playing || over) return;
    const i = setInterval(() => {
      setSnake(s => {
        const head = { x: s[0].x + dirRef.current.x, y: s[0].y + dirRef.current.y };
        if (head.x < 0 || head.y < 0 || head.x >= SIZE || head.y >= SIZE || s.some(p => eq(p, head))) {
          setOver(true); setPlaying(false);
          if (user && score > 0) { supabase.from("game_scores").insert({ user_id: user.id, game_type: "snake", score, level_reached: level + 1, time_spent_seconds: 0 }); awardXP(score); }
          return s;
        }
        const ate = eq(head, food);
        const ns = ate ? [head, ...s] : [head, ...s.slice(0, -1)];
        if (ate) { setScore(x => x + 10 * (level + 1)); setFood(newFood(ns)); }
        return ns;
      });
    }, LEVELS[level].ms);
    return () => clearInterval(i);
  }, [playing, over, food, level, newFood, score, user]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const d = dirRef.current;
      if (e.key === "ArrowUp" && d.y !== 1) setDir({ x: 0, y: -1 });
      if (e.key === "ArrowDown" && d.y !== -1) setDir({ x: 0, y: 1 });
      if (e.key === "ArrowLeft" && d.x !== 1) setDir({ x: -1, y: 0 });
      if (e.key === "ArrowRight" && d.x !== -1) setDir({ x: 1, y: 0 });
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const start = () => { setSnake([{ x: 7, y: 7 }]); setDir({ x: 1, y: 0 }); setFood({ x: 10, y: 7 }); setScore(0); setOver(false); setPlaying(true); };
  const turn = (nx: number, ny: number) => { const d = dirRef.current; if ((nx && d.x === -nx) || (ny && d.y === -ny)) return; setDir({ x: nx, y: ny }); };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-md mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center justify-between">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="font-display font-black text-lg">🐍 Ilon</h1>
          <span className="font-display font-black text-sm text-accent">Ball: {score}</span>
        </header>
        <main className="px-4 py-4 space-y-3">
          <div className="flex gap-2">
            {LEVELS.map((l, i) => (
              <button key={i} onClick={() => !playing && setLevel(i)} disabled={playing}
                className={`flex-1 px-2 py-2 rounded-xl text-xs font-extrabold border-2 ${level === i ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}>
                {l.name}
              </button>
            ))}
          </div>

          <div className="aspect-square bg-muted/30 rounded-2xl border-2 border-border p-1 grid mx-auto" style={{ gridTemplateColumns: `repeat(${SIZE}, 1fr)`, gridTemplateRows: `repeat(${SIZE}, 1fr)`, maxWidth: 360 }}>
            {Array.from({ length: SIZE * SIZE }).map((_, idx) => {
              const x = idx % SIZE, y = Math.floor(idx / SIZE);
              const isHead = eq(snake[0], { x, y });
              const isSnake = snake.some(p => eq(p, { x, y }));
              const isFood = eq(food, { x, y });
              return <div key={idx} className={`rounded-sm ${isHead ? "bg-primary" : isSnake ? "bg-primary/70" : isFood ? "bg-destructive" : ""}`} />;
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 max-w-[200px] mx-auto">
            <span />
            <button onClick={() => turn(0, -1)} className="bg-card border-2 border-border rounded-xl py-3 font-black">↑</button>
            <span />
            <button onClick={() => turn(-1, 0)} className="bg-card border-2 border-border rounded-xl py-3 font-black">←</button>
            <span />
            <button onClick={() => turn(1, 0)} className="bg-card border-2 border-border rounded-xl py-3 font-black">→</button>
            <span />
            <button onClick={() => turn(0, 1)} className="bg-card border-2 border-border rounded-xl py-3 font-black">↓</button>
            <span />
          </div>

          {(!playing || over) && (
            <button onClick={start} className="w-full btn-3d-green py-3 rounded-2xl font-display font-black">
              {over ? `Qayta boshlash · ${score} ball` : "Boshlash"}
            </button>
          )}
        </main>
      </div>
    </div>
  );
};

export default SnakeGame;
