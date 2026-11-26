import { useState, useEffect } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const words = [
  { word: "DASTUR", hint: "Kompyuter uchun ko'rsatmalar" },
  { word: "KITOB", hint: "O'qish uchun" },
  { word: "MAKTAB", hint: "Ta'lim muassasasi" },
  { word: "OLMA", hint: "Meva" },
  { word: "DARYO", hint: "Suv oqimi" },
  { word: "QUYOSH", hint: "Osmon jismi" },
  { word: "BULUT", hint: "Osmondan yomg'ir yog'diradi" },
  { word: "PAROL", hint: "Xavfsizlik kaliti" },
];

const WordPuzzleGame = ({ onBack }: { onBack: () => void }) => {
  const { user } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [scrambled, setScrambled] = useState<string[]>([]);
  const [guess, setGuess] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(false);

  const setupWord = (idx: number) => {
    const w = words[idx % words.length];
    const letters = w.word.split("").sort(() => Math.random() - 0.5);
    setScrambled(letters);
    setGuess([]);
    setSolved(false);
  };

  useEffect(() => { setupWord(0); }, []);

  useEffect(() => {
    const current = words[currentIndex % words.length];
    if (guess.join("") === current.word) {
      setSolved(true);
      setScore(s => s + 20);
      if (user) {
        supabase.from("game_scores").insert({
          user_id: user.id, game_type: "word-puzzle", score: score + 20, level_reached: currentIndex + 1, time_spent_seconds: 0,
        });
      }
    }
  }, [guess]);

  const addLetter = (letter: string, idx: number) => {
    setGuess(prev => [...prev, letter]);
    setScrambled(prev => prev.filter((_, i) => i !== idx));
  };

  const removeLetter = (idx: number) => {
    const letter = guess[idx];
    setGuess(prev => prev.filter((_, i) => i !== idx));
    setScrambled(prev => [...prev, letter]);
  };

  const nextWord = () => {
    setCurrentIndex(i => i + 1);
    setupWord(currentIndex + 1);
  };

  const current = words[currentIndex % words.length];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center justify-between">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display font-black text-lg">🧩 So'z jumboq</h1>
          <span className="font-display font-black text-sm text-accent">{score} ball</span>
        </header>

        <main className="px-4 py-8">
          <div className="text-center mb-6">
            <p className="text-sm text-muted-foreground font-semibold">Maslahat:</p>
            <p className="font-display font-black text-lg text-foreground">{current.hint}</p>
          </div>

          {/* Guess Area */}
          <div className="flex justify-center gap-2 mb-8">
            {current.word.split("").map((_, i) => (
              <button
                key={i}
                onClick={() => guess[i] && removeLetter(i)}
                className={`w-12 h-12 rounded-xl border-2 font-display font-black text-lg transition-all ${
                  guess[i]
                    ? solved ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground"
                    : "border-dashed border-muted-foreground/30 bg-background"
                }`}
              >
                {guess[i] || ""}
              </button>
            ))}
          </div>

          {/* Scrambled Letters */}
          <div className="flex justify-center gap-2 flex-wrap">
            {scrambled.map((letter, i) => (
              <button
                key={i}
                onClick={() => addLetter(letter, i)}
                className="w-12 h-12 bg-card rounded-xl border-2 border-border shadow-[0_3px_0_0_hsl(220_13%_82%)] font-display font-black text-lg text-foreground hover:shadow-none hover:translate-y-[3px] transition-all"
              >
                {letter}
              </button>
            ))}
          </div>

          {solved && (
            <div className="mt-8 text-center animate-bounce-in">
              <span className="text-4xl">🎉</span>
              <p className="font-display font-black text-lg text-primary mt-2">To'g'ri!</p>
              <button onClick={nextWord} className="mt-4 btn-3d-green px-8 py-3 rounded-2xl font-display font-black text-sm">
                Keyingi so'z →
              </button>
            </div>
          )}

          {!solved && guess.length === current.word.length && guess.join("") !== current.word && (
            <div className="mt-6 text-center">
              <button onClick={() => setupWord(currentIndex)} className="flex items-center gap-2 mx-auto text-sm font-bold text-muted-foreground hover:text-foreground">
                <RotateCcw className="w-4 h-4" /> Qayta urinish
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default WordPuzzleGame;
