import { useEffect, useState } from "react";
import { ArrowLeft, Flag } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const COUNTRIES = [
  { flag: "🇺🇿", name: "O'zbekiston" }, { flag: "🇰🇿", name: "Qozog'iston" }, { flag: "🇹🇯", name: "Tojikiston" },
  { flag: "🇰🇬", name: "Qirg'iziston" }, { flag: "🇹🇲", name: "Turkmaniston" }, { flag: "🇷🇺", name: "Rossiya" },
  { flag: "🇺🇸", name: "AQSh" }, { flag: "🇬🇧", name: "Buyuk Britaniya" }, { flag: "🇩🇪", name: "Germaniya" },
  { flag: "🇫🇷", name: "Fransiya" }, { flag: "🇯🇵", name: "Yaponiya" }, { flag: "🇨🇳", name: "Xitoy" },
  { flag: "🇰🇷", name: "Janubiy Koreya" }, { flag: "🇹🇷", name: "Turkiya" }, { flag: "🇮🇹", name: "Italiya" },
  { flag: "🇪🇸", name: "Ispaniya" }, { flag: "🇮🇳", name: "Hindiston" }, { flag: "🇧🇷", name: "Braziliya" },
  { flag: "🇨🇦", name: "Kanada" }, { flag: "🇦🇺", name: "Avstraliya" }, { flag: "🇲🇽", name: "Meksika" },
  { flag: "🇦🇷", name: "Argentina" }, { flag: "🇪🇬", name: "Misr" }, { flag: "🇿🇦", name: "JAR" },
  { flag: "🇸🇦", name: "Saudiya Arabistoni" }, { flag: "🇦🇪", name: "BAA" }, { flag: "🇮🇱", name: "Isroil" },
  { flag: "🇳🇱", name: "Niderlandiya" }, { flag: "🇸🇪", name: "Shvetsiya" }, { flag: "🇳🇴", name: "Norvegiya" },
];

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

const FlagQuizGame = ({ onBack }: { onBack: () => void }) => {
  const { user } = useAuth();
  const [level, setLevel] = useState(1); // 1=4opts, 2=6opts, 3=8opts
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [pool, setPool] = useState(() => shuffle(COUNTRIES));
  const [selected, setSelected] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const optionCount = level === 1 ? 4 : level === 2 ? 6 : 8;
  const totalRounds = 10;

  const current = pool[round];
  const options = (() => {
    if (!current) return [];
    const others = shuffle(COUNTRIES.filter((c) => c.name !== current.name)).slice(0, optionCount - 1);
    return shuffle([current, ...others]);
  })();
  const [opts, setOpts] = useState(options);

  useEffect(() => { setOpts(options); setSelected(null); }, [round, level]);

  const pick = (name: string) => {
    if (selected) return;
    setSelected(name);
    if (name === current.name) {
      setScore((s) => s + 10 * level + Math.floor(streak / 2) * 5);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
    }
    setTimeout(() => {
      if (round + 1 >= totalRounds) {
        setDone(true);
        if (user) supabase.from("game_scores").insert({
          user_id: user.id, game_type: "flag-quiz", score, level_reached: level, time_spent_seconds: 0,
        });
      } else {
        setRound((r) => r + 1);
      }
    }, 900);
  };

  const restart = () => { setRound(0); setScore(0); setStreak(0); setPool(shuffle(COUNTRIES)); setDone(false); setSelected(null); };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <Flag className="w-5 h-5 text-accent" />
          <h1 className="font-display font-black text-lg">Bayroqlar viktorinasi</h1>
        </header>

        <main className="px-4 py-6 space-y-4">
          <div className="flex gap-2">
            {[1, 2, 3].map((l) => (
              <button key={l} onClick={() => { setLevel(l); restart(); }}
                className={`flex-1 py-2 rounded-2xl border-2 font-display font-black text-xs ${level === l ? "bg-accent text-white border-transparent" : "bg-card border-border"}`}>
                Lvl {l} · {l === 1 ? "Oson" : l === 2 ? "O'rta" : "Qiyin"}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="bg-card rounded-2xl border-2 border-border p-3 text-center"><div className="text-[10px] font-bold text-muted-foreground">Tur</div><div className="font-display font-black text-xl">{round + 1}/{totalRounds}</div></div>
            <div className="bg-card rounded-2xl border-2 border-border p-3 text-center"><div className="text-[10px] font-bold text-muted-foreground">Ball</div><div className="font-display font-black text-xl text-primary">{score}</div></div>
            <div className="bg-card rounded-2xl border-2 border-border p-3 text-center"><div className="text-[10px] font-bold text-muted-foreground">Streak</div><div className="font-display font-black text-xl text-accent">🔥{streak}</div></div>
          </div>

          {done ? (
            <div className="bg-primary/10 border-2 border-primary/30 rounded-2xl p-6 text-center space-y-3">
              <p className="font-display font-black text-3xl text-primary">{score} ball</p>
              <button onClick={restart} className="btn-3d-green px-6 py-3 rounded-2xl font-display font-black">Qayta o'ynash</button>
            </div>
          ) : (
            <>
              <div className="bg-gradient-to-br from-accent to-primary rounded-3xl p-10 text-center shadow-elevated">
                <div className="text-8xl">{current?.flag}</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {opts.map((o) => {
                  const isRight = selected && o.name === current.name;
                  const isWrong = selected === o.name && o.name !== current.name;
                  return (
                    <button key={o.name} onClick={() => pick(o.name)}
                      className={`p-3 rounded-2xl border-2 font-display font-black text-sm transition-all ${
                        isRight ? "bg-primary text-primary-foreground border-transparent" :
                        isWrong ? "bg-destructive text-destructive-foreground border-transparent" :
                        "bg-card border-border hover:bg-muted/60"
                      }`}>
                      {o.name}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default FlagQuizGame;
