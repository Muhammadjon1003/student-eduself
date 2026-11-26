import { useState, useEffect, useRef } from "react";
import { ArrowLeft, RotateCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const colors = [
  { id: 0, base: "bg-primary", active: "bg-primary brightness-150" },
  { id: 1, base: "bg-accent", active: "bg-accent brightness-150" },
  { id: 2, base: "bg-info", active: "bg-info brightness-150" },
  { id: 3, base: "bg-secondary", active: "bg-secondary brightness-150" },
];

interface Props { onBack: () => void }

const SimonGame = ({ onBack }: Props) => {
  const { user, awardXP } = useAuth();
  const { toast } = useToast();
  const [seq, setSeq] = useState<number[]>([]);
  const [userIdx, setUserIdx] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [showing, setShowing] = useState(false);
  const [level, setLevel] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const startedAtRef = useRef(Date.now());

  const playSeq = async (s: number[]) => {
    setShowing(true);
    for (const id of s) {
      await new Promise((r) => setTimeout(r, 400));
      setActive(id);
      await new Promise((r) => setTimeout(r, 500));
      setActive(null);
    }
    setShowing(false);
    setUserIdx(0);
  };

  const next = () => {
    const newSeq = [...seq, Math.floor(Math.random() * 4)];
    setSeq(newSeq); setLevel(newSeq.length);
    void playSeq(newSeq);
  };

  useEffect(() => { next(); }, []);

  const click = (id: number) => {
    if (showing || gameOver) return;
    setActive(id); setTimeout(() => setActive(null), 200);
    if (seq[userIdx] !== id) {
      setGameOver(true);
      const score = level - 1;
      void saveScore(score);
      return;
    }
    if (userIdx + 1 >= seq.length) setTimeout(next, 700);
    else setUserIdx((x) => x + 1);
  };

  const saveScore = async (score: number) => {
    if (!user) return;
    await supabase.from("game_scores").insert({
      user_id: user.id, game_type: "simon", score,
      time_spent_seconds: Math.floor((Date.now() - startedAtRef.current) / 1000),
      level_reached: score,
    });
    if (score > 0) await awardXP(score * 5);
    toast({ title: `O'yin tugadi!`, description: `Daraja: ${score} • +${score * 5} XP` });
  };

  const restart = () => {
    setSeq([]); setLevel(0); setGameOver(false); setUserIdx(0);
    startedAtRef.current = Date.now();
    setTimeout(next, 300);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="font-display font-black text-lg flex-1">Simon Says</h1>
        <span className="font-display font-black text-sm text-primary">Lv.{level}</span>
      </header>
      <main className="px-4 py-8 max-w-md mx-auto">
        <p className="text-center text-sm text-muted-foreground font-semibold mb-6">
          {showing ? "Kuzating..." : gameOver ? "O'yin tugadi" : "Ketma-ketlikni takrorlang"}
        </p>
        <div className="grid grid-cols-2 gap-3 aspect-square">
          {colors.map((c) => (
            <button key={c.id} onClick={() => click(c.id)} disabled={showing}
              className={`rounded-3xl transition-all ${active === c.id ? c.active + " scale-95" : c.base + " opacity-70 hover:opacity-100"}`} />
          ))}
        </div>
        {gameOver && (
          <button onClick={restart} className="mt-6 w-full btn-3d-green h-12 rounded-2xl font-display font-black flex items-center justify-center gap-2">
            <RotateCw className="w-4 h-4" /> Qayta boshlash
          </button>
        )}
      </main>
    </div>
  );
};

export default SimonGame;
