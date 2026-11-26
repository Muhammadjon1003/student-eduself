import { useState, useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

// 2x4 grid of pads. Sequence grows; tap to repeat.
const PADS = [
  { id: 0, color: "bg-primary", freq: 261.63 },
  { id: 1, color: "bg-accent", freq: 329.63 },
  { id: 2, color: "bg-secondary", freq: 392.0 },
  { id: 3, color: "bg-info", freq: 523.25 },
  { id: 4, color: "bg-destructive", freq: 587.33 },
  { id: 5, color: "bg-primary/70", freq: 659.25 },
  { id: 6, color: "bg-accent/70", freq: 783.99 },
  { id: 7, color: "bg-secondary/70", freq: 1046.5 },
];

const beep = (freq: number, ms = 220) => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = freq; o.type = "sine"; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.18, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
    o.start(); o.stop(ctx.currentTime + ms / 1000);
  } catch {}
};

const PianoMemoryGame = ({ onBack }: { onBack: () => void }) => {
  const { user, awardXP } = useAuth();
  const [seq, setSeq] = useState<number[]>([]);
  const [idx, setIdx] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [showing, setShowing] = useState(false);
  const [over, setOver] = useState(false);

  const nextRound = (s: number[]) => {
    const ns = [...s, Math.floor(Math.random() * 8)];
    setSeq(ns); setIdx(0); play(ns);
  };

  const play = async (s: number[]) => {
    setShowing(true);
    for (const id of s) {
      await new Promise(r => setTimeout(r, 380));
      setActive(id); beep(PADS[id].freq);
      await new Promise(r => setTimeout(r, 420));
      setActive(null);
    }
    setShowing(false);
  };

  useEffect(() => { nextRound([]); }, []);

  const tap = (id: number) => {
    if (showing || over) return;
    setActive(id); beep(PADS[id].freq, 150);
    setTimeout(() => setActive(null), 180);
    if (seq[idx] !== id) {
      setOver(true);
      const score = (seq.length - 1) * 10;
      if (user && score > 0) { awardXP(score); supabase.from("game_scores").insert({ user_id: user.id, game_type: "piano-memory", score, level_reached: seq.length - 1, time_spent_seconds: 0 }); }
      return;
    }
    if (idx + 1 >= seq.length) setTimeout(() => nextRound(seq), 600);
    else setIdx(idx + 1);
  };

  const restart = () => { setSeq([]); setIdx(0); setOver(false); setTimeout(() => nextRound([]), 200); };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-md mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="font-display font-black text-lg flex-1">🎹 Pianino xotira</h1>
          <span className="font-display font-black text-sm text-primary">Tur: {seq.length}</span>
        </header>
        <main className="px-4 py-6 space-y-4">
          <p className="text-center text-sm font-semibold text-muted-foreground">{showing ? "Kuzating va eshiting..." : over ? "Xato! Qayta urinib ko'ring" : "Ketma-ketlikni takrorlang"}</p>
          <div className="grid grid-cols-4 gap-2 aspect-square">
            {PADS.map(p => (
              <button key={p.id} onClick={() => tap(p.id)} disabled={showing}
                className={`rounded-2xl transition-all ${active === p.id ? `${p.color} brightness-150 scale-95` : `${p.color} opacity-80 active:opacity-100`}`} />
            ))}
          </div>
          {over && (
            <button onClick={restart} className="w-full btn-3d-green py-3 rounded-2xl font-display font-black">Qayta boshlash</button>
          )}
        </main>
      </div>
    </div>
  );
};

export default PianoMemoryGame;
