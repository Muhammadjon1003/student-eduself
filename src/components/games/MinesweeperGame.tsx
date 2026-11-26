import { useState, useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const SIZES = [
  { name: "4×4", n: 4, mines: 3 },
  { name: "6×6", n: 6, mines: 7 },
  { name: "8×8", n: 8, mines: 12 },
];

type Cell = { mine: boolean; open: boolean; flag: boolean; n: number };

const build = (n: number, mines: number): Cell[][] => {
  const grid: Cell[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => ({ mine: false, open: false, flag: false, n: 0 })));
  let placed = 0;
  while (placed < mines) {
    const x = Math.floor(Math.random() * n), y = Math.floor(Math.random() * n);
    if (!grid[y][x].mine) { grid[y][x].mine = true; placed++; }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (grid[y][x].mine) continue;
    let c = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const ny = y + dy, nx = x + dx;
      if (ny >= 0 && ny < n && nx >= 0 && nx < n && grid[ny][nx].mine) c++;
    }
    grid[y][x].n = c;
  }
  return grid;
};

const MinesweeperGame = ({ onBack }: { onBack: () => void }) => {
  const { user, awardXP } = useAuth();
  const [level, setLevel] = useState(0);
  const [grid, setGrid] = useState<Cell[][]>(() => build(SIZES[0].n, SIZES[0].mines));
  const [over, setOver] = useState<"win" | "lose" | null>(null);
  const [flagMode, setFlagMode] = useState(false);

  const reset = (lv = level) => { setGrid(build(SIZES[lv].n, SIZES[lv].mines)); setOver(null); };

  const flood = (g: Cell[][], y: number, x: number) => {
    const n = g.length;
    if (y < 0 || y >= n || x < 0 || x >= n || g[y][x].open || g[y][x].flag) return;
    g[y][x].open = true;
    if (g[y][x].n === 0 && !g[y][x].mine) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) flood(g, y + dy, x + dx);
    }
  };

  const click = (y: number, x: number) => {
    if (over) return;
    const g = grid.map(r => r.map(c => ({ ...c })));
    if (flagMode) { g[y][x].flag = !g[y][x].flag; setGrid(g); return; }
    if (g[y][x].flag) { setGrid(g); return; }
    if (g[y][x].mine) { g.forEach(r => r.forEach(c => { if (c.mine) c.open = true; })); setOver("lose"); setGrid(g); return; }
    flood(g, y, x);
    const won = g.every(r => r.every(c => c.mine || c.open));
    setGrid(g);
    if (won) setOver("win");
  };

  useEffect(() => {
    if (over === "win" && user) {
      const score = 50 * (level + 1);
      awardXP(score);
      supabase.from("game_scores").insert({ user_id: user.id, game_type: "minesweeper", score, level_reached: level + 1, time_spent_seconds: 0 });
    }
  }, [over]);

  const n = SIZES[level].n;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-md mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="font-display font-black text-lg flex-1">💣 Minalar</h1>
        </header>
        <main className="px-4 py-4 space-y-3">
          <div className="flex gap-2">
            {SIZES.map((s, i) => (
              <button key={i} onClick={() => { setLevel(i); reset(i); }}
                className={`flex-1 px-2 py-2 rounded-xl text-xs font-extrabold border-2 ${level === i ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}>
                {s.name}
              </button>
            ))}
          </div>
          <button onClick={() => setFlagMode(f => !f)}
            className={`w-full py-2 rounded-xl font-extrabold text-sm border-2 ${flagMode ? "bg-accent text-accent-foreground border-accent" : "bg-card border-border"}`}>
            {flagMode ? "🚩 Bayroq rejimi" : "👆 Ochish rejimi"}
          </button>
          <div className="grid gap-1 mx-auto" style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, maxWidth: 360 }}>
            {grid.map((row, y) => row.map((c, x) => (
              <button key={`${y}-${x}`} onClick={() => click(y, x)}
                className={`aspect-square rounded-md text-xs font-black border-2 ${c.open ? (c.mine ? "bg-destructive border-destructive" : "bg-muted border-border") : "bg-card border-border active:scale-95"}`}>
                {c.open ? (c.mine ? "💣" : c.n || "") : c.flag ? "🚩" : ""}
              </button>
            )))}
          </div>
          {over && (
            <div className="text-center animate-bounce-in space-y-3">
              <p className="font-display font-black text-xl">{over === "win" ? "🏆 G'alaba!" : "💥 Yutqazdingiz"}</p>
              <button onClick={() => reset()} className="btn-3d-green px-6 py-3 rounded-2xl font-display font-black text-sm">Qayta o'ynash</button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default MinesweeperGame;
