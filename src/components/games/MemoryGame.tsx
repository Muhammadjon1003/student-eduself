import { useState, useEffect } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const emojis = ["🧠", "⚡", "🎯", "🔥", "💎", "🏆", "📚", "🎮"];

interface Card {
  id: number;
  emoji: string;
  flipped: boolean;
  matched: boolean;
}

const MemoryGame = ({ onBack }: { onBack: () => void }) => {
  const { user } = useAuth();
  const [cards, setCards] = useState<Card[]>([]);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matches, setMatches] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [startTime] = useState(Date.now());

  const initGame = () => {
    const shuffled = [...emojis, ...emojis]
      .sort(() => Math.random() - 0.5)
      .map((emoji, i) => ({ id: i, emoji, flipped: false, matched: false }));
    setCards(shuffled);
    setFlippedIds([]);
    setMoves(0);
    setMatches(0);
    setGameOver(false);
  };

  useEffect(() => { initGame(); }, []);

  useEffect(() => {
    if (matches === emojis.length && matches > 0) {
      setGameOver(true);
      if (user) {
        const score = Math.max(0, 1000 - moves * 20);
        const timeSpent = Math.floor((Date.now() - startTime) / 1000);
        supabase.from("game_scores").insert({
          user_id: user.id, game_type: "memory", score, level_reached: 1, time_spent_seconds: timeSpent,
        });
      }
    }
  }, [matches]);

  useEffect(() => {
    if (flippedIds.length === 2) {
      const [a, b] = flippedIds;
      if (cards[a].emoji === cards[b].emoji) {
        setCards(prev => prev.map(c => c.id === a || c.id === b ? { ...c, matched: true } : c));
        setMatches(m => m + 1);
        setFlippedIds([]);
      } else {
        setTimeout(() => {
          setCards(prev => prev.map(c => c.id === a || c.id === b ? { ...c, flipped: false } : c));
          setFlippedIds([]);
        }, 800);
      }
    }
  }, [flippedIds]);

  const flipCard = (id: number) => {
    if (flippedIds.length >= 2 || cards[id].flipped || cards[id].matched) return;
    setCards(prev => prev.map(c => c.id === id ? { ...c, flipped: true } : c));
    setFlippedIds(prev => [...prev, id]);
    setMoves(m => m + 1);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center justify-between">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display font-black text-lg">🧠 Xotira</h1>
          <button onClick={initGame} className="p-2 rounded-xl hover:bg-muted/60">
            <RotateCcw className="w-5 h-5" />
          </button>
        </header>

        <main className="px-4 py-6">
          <div className="flex justify-between mb-4">
            <span className="font-display font-black text-sm text-muted-foreground">Urinishlar: {moves}</span>
            <span className="font-display font-black text-sm text-primary">Juftlar: {matches}/{emojis.length}</span>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {cards.map((card) => (
              <button
                key={card.id}
                onClick={() => flipCard(card.id)}
                className={`aspect-square rounded-2xl text-3xl font-display font-black transition-all duration-300 ${
                  card.flipped || card.matched
                    ? "bg-primary/10 border-2 border-primary scale-100"
                    : "bg-card border-2 border-border shadow-[0_3px_0_0_hsl(220_13%_82%)] hover:shadow-none hover:translate-y-[3px]"
                } ${card.matched ? "opacity-60" : ""}`}
              >
                {card.flipped || card.matched ? card.emoji : "?"}
              </button>
            ))}
          </div>

          {gameOver && (
            <div className="mt-6 bg-primary/10 rounded-3xl p-6 text-center animate-bounce-in">
              <span className="text-5xl">🎉</span>
              <h2 className="font-display font-black text-xl text-foreground mt-2">Tabriklaymiz!</h2>
              <p className="text-sm text-muted-foreground font-semibold">{moves} urinishda topildi!</p>
              <button onClick={initGame} className="mt-4 btn-3d-green px-8 py-3 rounded-2xl font-display font-black text-sm">
                Qayta o'ynash
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default MemoryGame;
