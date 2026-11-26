import { useState, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

type Phase = "waiting" | "ready" | "go" | "result" | "too-early";

const ReactionGame = ({ onBack }: { onBack: () => void }) => {
  const { user } = useAuth();
  const [phase, setPhase] = useState<Phase>("waiting");
  const [reactionTime, setReactionTime] = useState(0);
  const [bestTime, setBestTime] = useState(Infinity);
  const [attempts, setAttempts] = useState<number[]>([]);
  const startRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const startRound = () => {
    setPhase("ready");
    const delay = 2000 + Math.random() * 3000;
    timerRef.current = setTimeout(() => {
      startRef.current = Date.now();
      setPhase("go");
    }, delay);
  };

  const handleClick = () => {
    if (phase === "waiting") {
      startRound();
    } else if (phase === "ready") {
      clearTimeout(timerRef.current);
      setPhase("too-early");
    } else if (phase === "go") {
      const time = Date.now() - startRef.current;
      setReactionTime(time);
      setAttempts(prev => [...prev, time]);
      if (time < bestTime) setBestTime(time);
      setPhase("result");

      if (user) {
        const score = Math.max(0, 1000 - time);
        supabase.from("game_scores").insert({
          user_id: user.id, game_type: "reaction", score, level_reached: 1, time_spent_seconds: Math.floor(time / 1000),
        });
      }
    } else {
      startRound();
    }
  };

  const bgColor = {
    waiting: "bg-info",
    ready: "bg-destructive",
    go: "bg-primary",
    result: "bg-info",
    "too-early": "bg-accent",
  }[phase];

  const message = {
    waiting: "Boshlash uchun bosing",
    ready: "Kutib turing... yashil rang chiqguncha bosMANG!",
    go: "HOZIR BOSING!",
    result: `${reactionTime} ms`,
    "too-early": "Juda erta bosdingiz! Qayta urinish uchun bosing",
  }[phase];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center justify-between">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display font-black text-lg">👁️ Reaksiya</h1>
          <span className="font-display font-black text-sm text-primary">
            {bestTime < Infinity ? `Eng yaxshi: ${bestTime}ms` : ""}
          </span>
        </header>

        <main className="px-4 py-6">
          <button
            onClick={handleClick}
            className={`w-full aspect-[4/3] rounded-3xl ${bgColor} flex flex-col items-center justify-center transition-colors cursor-pointer shadow-elevated`}
          >
            <span className="font-display font-black text-xl text-primary-foreground text-center px-6">
              {message}
            </span>
            {phase === "result" && (
              <span className="text-sm text-primary-foreground/80 font-semibold mt-2">
                Qayta urinish uchun bosing
              </span>
            )}
          </button>

          {attempts.length > 0 && (
            <div className="mt-6 bg-card rounded-2xl border-2 border-border p-4 shadow-card">
              <h3 className="font-display font-black text-sm text-foreground mb-3">Natijalar</h3>
              <div className="space-y-2">
                {attempts.slice(-5).reverse().map((t, i) => (
                  <div key={i} className="flex justify-between items-center bg-background rounded-xl px-4 py-2">
                    <span className="text-sm font-bold text-muted-foreground">#{attempts.length - i}</span>
                    <span className={`font-display font-black text-sm ${t < 300 ? "text-primary" : t < 500 ? "text-accent" : "text-destructive"}`}>
                      {t} ms
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default ReactionGame;
