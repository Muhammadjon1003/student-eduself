import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowLeft, RotateCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface Props { onBack: () => void }

type Grid = number[][];
const SIZE = 4;

const empty = (): Grid => Array.from({ length: SIZE }, () => Array(SIZE).fill(0));

const addRandom = (g: Grid): Grid => {
  const empties: [number, number][] = [];
  g.forEach((row, i) => row.forEach((v, j) => { if (v === 0) empties.push([i, j]); }));
  if (!empties.length) return g;
  const [i, j] = empties[Math.floor(Math.random() * empties.length)];
  const ng = g.map((r) => [...r]);
  ng[i][j] = Math.random() < 0.9 ? 2 : 4;
  return ng;
};

const slide = (row: number[]): { row: number[]; gained: number } => {
  const arr = row.filter((v) => v !== 0);
  let gained = 0;
  for (let i = 0; i < arr.length - 1; i++) {
    if (arr[i] === arr[i + 1]) { arr[i] *= 2; gained += arr[i]; arr.splice(i + 1, 1); }
  }
  while (arr.length < SIZE) arr.push(0);
  return { row: arr, gained };
};

const rotate = (g: Grid): Grid => g[0].map((_, i) => g.map((r) => r[i]).reverse());

const move = (g: Grid, dir: "left" | "right" | "up" | "down"): { grid: Grid; gained: number; moved: boolean } => {
  let rotated = g.map((r) => [...r]);
  const rotations = { left: 0, up: 1, right: 2, down: 3 }[dir];
  for (let i = 0; i < rotations; i++) rotated = rotate(rotated);
  let gained = 0;
  const newGrid = rotated.map((row) => { const r = slide(row); gained += r.gained; return r.row; });
  for (let i = 0; i < (4 - rotations) % 4; i++) rotated.splice(0);
  let final = newGrid;
  for (let i = 0; i < (4 - rotations) % 4; i++) final = rotate(final);
  const moved = JSON.stringify(final) !== JSON.stringify(g);
  return { grid: final, gained, moved };
};

const tileColor = (n: number) => {
  const colors: Record<number, string> = {
    0: "bg-muted", 2: "bg-muted text-foreground", 4: "bg-muted/80 text-foreground",
    8: "bg-accent text-accent-foreground", 16: "bg-accent text-accent-foreground",
    32: "bg-secondary text-primary-foreground", 64: "bg-secondary text-primary-foreground",
    128: "bg-primary text-primary-foreground", 256: "bg-primary text-primary-foreground",
    512: "bg-info text-primary-foreground", 1024: "bg-info text-primary-foreground",
    2048: "bg-destructive text-primary-foreground",
  };
  return colors[n] || "bg-destructive text-primary-foreground";
};

const Game2048 = ({ onBack }: Props) => {
  const { user, awardXP } = useAuth();
  const { toast } = useToast();
  const [grid, setGrid] = useState<Grid>(() => addRandom(addRandom(empty())));
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const startedAt = useRef(Date.now());
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const handleMove = useCallback((dir: "left" | "right" | "up" | "down") => {
    if (over) return;
    setGrid((g) => {
      const { grid: ng, gained, moved } = move(g, dir);
      if (!moved) return g;
      setScore((s) => s + gained);
      const withRandom = addRandom(ng);
      // check game over
      const dirs: ("left" | "right" | "up" | "down")[] = ["left", "right", "up", "down"];
      const canMove = dirs.some((d) => move(withRandom, d).moved);
      if (!canMove) {
        setOver(true);
        if (user) {
          supabase.from("game_scores").insert({
            user_id: user.id, game_type: "2048", score: score + gained,
            time_spent_seconds: Math.floor((Date.now() - startedAt.current) / 1000),
            level_reached: Math.max(...withRandom.flat()),
          });
          if ((score + gained) > 0) awardXP(Math.floor((score + gained) / 100));
          toast({ title: "O'yin tugadi", description: `Ball: ${score + gained}` });
        }
      }
      return withRandom;
    });
  }, [over, score, user, awardXP, toast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, any> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
      if (map[e.key]) { e.preventDefault(); handleMove(map[e.key]); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleMove]);

  const onTouchStart = (e: React.TouchEvent) => { touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    if (Math.abs(dx) < 30 && Math.abs(dy) < 30) return;
    if (Math.abs(dx) > Math.abs(dy)) handleMove(dx > 0 ? "right" : "left");
    else handleMove(dy > 0 ? "down" : "up");
    touchStart.current = null;
  };

  const restart = () => { setGrid(addRandom(addRandom(empty()))); setScore(0); setOver(false); startedAt.current = Date.now(); };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="font-display font-black text-lg flex-1">2048</h1>
        <span className="font-display font-black text-sm text-primary">{score}</span>
      </header>
      <main className="px-4 py-6 max-w-md mx-auto">
        <p className="text-center text-xs text-muted-foreground font-semibold mb-3">Tugmalar yoki swipe bilan harakatlantiring</p>
        <div className="bg-muted/40 p-2 rounded-2xl select-none touch-none" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <div className="grid grid-cols-4 gap-2 aspect-square">
            {grid.flat().map((v, i) => (
              <div key={i} className={`${tileColor(v)} rounded-xl flex items-center justify-center font-display font-black text-xl transition-all`}>
                {v > 0 ? v : ""}
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 mt-4 max-w-[200px] mx-auto">
          <div></div>
          <button onClick={() => handleMove("up")} className="btn-3d-green h-12 rounded-2xl font-display font-black">↑</button>
          <div></div>
          <button onClick={() => handleMove("left")} className="btn-3d-green h-12 rounded-2xl font-display font-black">←</button>
          <button onClick={() => handleMove("down")} className="btn-3d-green h-12 rounded-2xl font-display font-black">↓</button>
          <button onClick={() => handleMove("right")} className="btn-3d-green h-12 rounded-2xl font-display font-black">→</button>
        </div>
        {over && (
          <button onClick={restart} className="mt-4 w-full btn-3d-purple h-12 rounded-2xl font-display font-black flex items-center justify-center gap-2">
            <RotateCw className="w-4 h-4" /> Qayta boshlash
          </button>
        )}
      </main>
    </div>
  );
};

export default Game2048;
