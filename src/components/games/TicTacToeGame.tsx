import { useState, useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

type Cell = "X" | "O" | null;
const LEVELS = [
  { name: "Oson", desc: "Random AI" },
  { name: "O'rta", desc: "Blokli AI" },
  { name: "Qiyin", desc: "Mukammal AI (minimax)" },
];

const winLines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const winner = (b: Cell[]): Cell | "draw" | null => {
  for (const [a,b1,c] of winLines) if (b[a] && b[a] === b[b1] && b[a] === b[c]) return b[a];
  return b.every(x => x) ? "draw" : null;
};

const minimax = (b: Cell[], isMax: boolean): number => {
  const w = winner(b);
  if (w === "O") return 1; if (w === "X") return -1; if (w === "draw") return 0;
  const scores: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (!b[i]) { b[i] = isMax ? "O" : "X"; scores.push(minimax(b, !isMax)); b[i] = null; }
  }
  return isMax ? Math.max(...scores) : Math.min(...scores);
};

const aiMove = (b: Cell[], level: number): number => {
  const empty = b.map((c, i) => c ? -1 : i).filter(i => i >= 0);
  if (level === 0) return empty[Math.floor(Math.random() * empty.length)];
  if (level === 1) {
    for (const i of empty) { const t=[...b]; t[i]="O"; if (winner(t)==="O") return i; }
    for (const i of empty) { const t=[...b]; t[i]="X"; if (winner(t)==="X") return i; }
    return empty[Math.floor(Math.random() * empty.length)];
  }
  let best = -Infinity, mv = empty[0];
  for (const i of empty) { const t=[...b]; t[i]="O"; const s = minimax(t, false); if (s > best) { best = s; mv = i; } }
  return mv;
};

const TicTacToeGame = ({ onBack }: { onBack: () => void }) => {
  const { user, awardXP } = useAuth();
  const [level, setLevel] = useState(0);
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<"X" | "O">("X");
  const [stats, setStats] = useState({ w: 0, l: 0, d: 0 });
  const w = winner(board);

  useEffect(() => {
    if (w || turn !== "O") return;
    const t = setTimeout(() => {
      const mv = aiMove(board, level);
      const nb = [...board]; nb[mv] = "O"; setBoard(nb); setTurn("X");
    }, 400);
    return () => clearTimeout(t);
  }, [turn, w]);

  useEffect(() => {
    if (!w) return;
    if (w === "X") { setStats(s => ({ ...s, w: s.w + 1 })); if (user) { awardXP(10 * (level + 1)); supabase.from("game_scores").insert({ user_id: user.id, game_type: "tic-tac-toe", score: 10 * (level + 1), level_reached: level + 1, time_spent_seconds: 0 }); } }
    else if (w === "O") setStats(s => ({ ...s, l: s.l + 1 }));
    else setStats(s => ({ ...s, d: s.d + 1 }));
  }, [w]);

  const play = (i: number) => { if (board[i] || w || turn !== "X") return; const nb = [...board]; nb[i] = "X"; setBoard(nb); setTurn("O"); };
  const reset = () => { setBoard(Array(9).fill(null)); setTurn("X"); };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-md mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="font-display font-black text-lg flex-1">⭕ Krestik-Nolik</h1>
        </header>
        <main className="px-4 py-4 space-y-4">
          <div className="flex gap-2">
            {LEVELS.map((l, i) => (
              <button key={i} onClick={() => { setLevel(i); reset(); }}
                className={`flex-1 px-2 py-2 rounded-xl text-xs font-extrabold border-2 ${level === i ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}>
                {l.name}
              </button>
            ))}
          </div>
          <div className="flex justify-around text-sm font-extrabold">
            <span className="text-primary">G'olib: {stats.w}</span>
            <span className="text-muted-foreground">Durang: {stats.d}</span>
            <span className="text-destructive">Mag'lub: {stats.l}</span>
          </div>
          <div className="grid grid-cols-3 gap-2 aspect-square">
            {board.map((c, i) => (
              <button key={i} onClick={() => play(i)}
                className="bg-card rounded-2xl border-2 border-border text-5xl font-black flex items-center justify-center active:scale-95">
                <span className={c === "X" ? "text-primary" : "text-secondary"}>{c || ""}</span>
              </button>
            ))}
          </div>
          {w && (
            <div className="text-center space-y-3 animate-bounce-in">
              <p className="font-display font-black text-xl">
                {w === "X" ? "🎉 Siz yutdingiz!" : w === "O" ? "😅 AI yutdi" : "🤝 Durang"}
              </p>
              <button onClick={reset} className="btn-3d-green px-6 py-3 rounded-2xl font-display font-black text-sm">Qayta o'ynash</button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default TicTacToeGame;
