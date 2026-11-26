import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Keyboard, Lock, Trophy, Zap, Target, Flame, Code2, Check } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Mode = "speed" | "accuracy" | "streak" | "code";

interface Level {
  id: number;
  name: string;
  mode: Mode;
  time: number;
  text: string;
  passWpm: number;
  passAcc: number;
}

const LEVELS: Level[] = [
  // Speed mode - short to medium
  { id: 1, name: "Boshlang'ich", mode: "speed", time: 60, passWpm: 15, passAcc: 80,
    text: "tez yozish mahorat talab qiladi va sabr bilan o'rganiladi" },
  { id: 2, name: "Oson so'zlar", mode: "speed", time: 60, passWpm: 20, passAcc: 80,
    text: "har kuni amaliyot qilish orqali siz tezroq va aniqroq yoza olasiz" },
  { id: 3, name: "Qisqa matn", mode: "speed", time: 70, passWpm: 25, passAcc: 82,
    text: "Ta'lim - bu insonning eng kuchli quroli bo'lib, dunyoni o'zgartirishi mumkin va kelajakni quradi." },

  // Accuracy mode - no mistakes allowed
  { id: 4, name: "Aniq yozish", mode: "accuracy", time: 90, passWpm: 20, passAcc: 95,
    text: "Aniqlik tezlikdan muhimroq. Har bir harfni e'tibor bilan yozing va xatolardan saqlaning." },
  { id: 5, name: "Tinish belgilar", mode: "accuracy", time: 100, passWpm: 22, passAcc: 95,
    text: "Bugun, ertaga va kelasi haftada: rejalashtirish, bajarish, tahlil qilish - muvaffaqiyat siri shu!" },

  // Streak mode - one mistake breaks streak
  { id: 6, name: "Ketma-ket", mode: "streak", time: 90, passWpm: 25, passAcc: 90,
    text: "Bir xato qilsangiz seriya buziladi. Diqqat bilan, sekin va ishonchli yozing - mahorat shu yerdan boshlanadi." },
  { id: 7, name: "Uzun seriya", mode: "streak", time: 120, passWpm: 28, passAcc: 92,
    text: "Muvaffaqiyatga erishish uchun har kuni kichik qadamlar tashlash kerak. Sabr, mehnat va izchillik - bu uchlik sizni cho'qqiga olib chiqadi. Hech qachon to'xtamang." },

  // Speed - longer texts
  { id: 8, name: "O'rta matn", mode: "speed", time: 120, passWpm: 30, passAcc: 88,
    text: "Sun'iy intellekt rivojlanishi bilan bizning hayotimizning ko'p sohalari avtomatlashmoqda. Bu yangi imkoniyatlar yaratadi, lekin yangi muammolarni ham keltirib chiqaradi. Insonlar moslashishi kerak." },
  { id: 9, name: "Qiyin matn", mode: "speed", time: 150, passWpm: 35, passAcc: 88,
    text: "Texnologiyalarning jadal rivojlanishi ta'lim tizimini ham o'zgartirmoqda. Onlayn kurslar, virtual sinflar va interaktiv platformalar talabalarga butun dunyodan bilim olish imkonini bermoqda. Bu inqilob ta'lim sifatini oshirmoqda." },

  // Code mode - HTML
  { id: 10, name: "HTML asoslari", mode: "code", time: 100, passWpm: 20, passAcc: 95,
    text: `<div class="container"><h1>Salom</h1><p>Dunyo!</p></div>` },
  // Code - CSS
  { id: 11, name: "CSS kodi", mode: "code", time: 120, passWpm: 22, passAcc: 95,
    text: `.btn { padding: 12px 24px; background: #3b82f6; color: white; border-radius: 8px; }` },
  // Code - JavaScript
  { id: 12, name: "JavaScript", mode: "code", time: 150, passWpm: 25, passAcc: 95,
    text: `const sum = (a, b) => a + b;\nconst arr = [1, 2, 3].map(n => n * 2);\nconsole.log(sum(5, 10));` },
  // Code - React/TSX
  { id: 13, name: "React TSX", mode: "code", time: 180, passWpm: 25, passAcc: 95,
    text: `const Button = ({ label }: { label: string }) => {\n  return <button onClick={() => alert(label)}>{label}</button>;\n};` },
  // Code - Python
  { id: 14, name: "Python", mode: "code", time: 180, passWpm: 28, passAcc: 95,
    text: `def fibonacci(n):\n    if n <= 1:\n        return n\n    return fibonacci(n - 1) + fibonacci(n - 2)\n\nprint([fibonacci(i) for i in range(10)])` },
  // Master - mixed long
  { id: 15, name: "Mutaxassis", mode: "speed", time: 180, passWpm: 40, passAcc: 92,
    text: "Muvaffaqiyat - bu kichik harakatlarning kun sayin takrorlanishi natijasidir. Sabr kalitidir, intizom esa eshikdir. Har bir kun yangi imkoniyat, har bir lahza yangi boshlanish. Hech qachon kech emas, faqat boshlash kerak. Kelajak bugundan boshlanadi!" },
];

const STORAGE_KEY = "typing-progress-v2";

const modeMeta: Record<Mode, { label: string; icon: any; color: string }> = {
  speed:    { label: "Tezlik",    icon: Zap,    color: "text-warning" },
  accuracy: { label: "Aniqlik",   icon: Target, color: "text-primary" },
  streak:   { label: "Ketma-ket", icon: Flame,  color: "text-destructive" },
  code:     { label: "Kod",       icon: Code2,  color: "text-info" },
};

const loadProgress = (): number => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 1;
    const v = parseInt(JSON.parse(raw)?.maxUnlocked ?? "1", 10);
    return Number.isFinite(v) && v >= 1 ? v : 1;
  } catch { return 1; }
};
const saveProgress = (maxUnlocked: number) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ maxUnlocked })); } catch {}
};

const TypingSpeedGame = ({ onBack }: { onBack: () => void }) => {
  const { user } = useAuth();
  const [maxUnlocked, setMaxUnlocked] = useState<number>(loadProgress());
  const [levelIdx, setLevelIdx] = useState(0);
  const [input, setInput] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(LEVELS[0].time);
  const [done, setDone] = useState(false);
  const [streakBroken, setStreakBroken] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const level = LEVELS[levelIdx];
  const Meta = modeMeta[level.mode];
  const Icon = Meta.icon;

  useEffect(() => {
    if (!startedAt || done) return;
    const t = setInterval(() => {
      setTimeLeft((p) => {
        if (p <= 1) { setDone(true); return 0; }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [startedAt, done]);

  // Detect completion
  useEffect(() => {
    if (input === level.text && !done) setDone(true);
  }, [input, level.text, done]);

  // Streak mode: any wrong char ends the run
  useEffect(() => {
    if (level.mode !== "streak" || !startedAt || done) return;
    for (let i = 0; i < input.length; i++) {
      if (input[i] !== level.text[i]) {
        setStreakBroken(true);
        setDone(true);
        break;
      }
    }
  }, [input, level, startedAt, done]);

  const stats = useMemo(() => {
    const correct = input.split("").filter((c, i) => c === level.text[i]).length;
    const accuracy = input.length ? Math.round((correct / input.length) * 100) : 100;
    const elapsed = startedAt ? Math.max(1, Math.floor((Date.now() - startedAt) / 1000)) : 1;
    const words = input.split(/\s+/).filter(Boolean).length;
    const wpm = startedAt ? Math.round((words / elapsed) * 60) : 0;
    return { accuracy, wpm, correct };
  }, [input, level.text, startedAt, done, timeLeft]);

  const completed = input === level.text;
  const passed = !streakBroken && completed && stats.wpm >= level.passWpm && stats.accuracy >= level.passAcc;

  // Save on completion
  useEffect(() => {
    if (!done) return;
    if (passed && level.id >= maxUnlocked) {
      const next = Math.min(LEVELS.length, level.id + 1);
      setMaxUnlocked(next);
      saveProgress(next);
      toast.success(`Level ${level.id} o'tildi! Keyingisi ochildi`);
    } else if (!passed) {
      const reason = streakBroken ? "Seriya buzildi" : !completed ? "Matn tugamadi" : "Talab bajarilmadi";
      toast.error(reason);
    }
    if (user && startedAt) {
      const seconds = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
      supabase.from("game_scores").insert({
        user_id: user.id, game_type: "typing-speed",
        score: stats.wpm * level.id, level_reached: level.id, time_spent_seconds: seconds,
      });
    }
  }, [done]);

  const start = () => {
    setInput("");
    setTimeLeft(level.time);
    setDone(false);
    setStreakBroken(false);
    setStartedAt(Date.now());
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const selectLevel = (i: number) => {
    if (LEVELS[i].id > maxUnlocked) {
      toast.error("Avval oldingi levelni o'ting");
      return;
    }
    setLevelIdx(i); setStartedAt(null); setInput(""); setDone(false);
    setStreakBroken(false); setTimeLeft(LEVELS[i].time);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto pb-10">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <Keyboard className="w-5 h-5 text-info" />
          <h1 className="font-display font-black text-lg flex-1">Yozish tezligi</h1>
          <div className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
            <Trophy className="w-4 h-4 text-warning" /> {maxUnlocked - 1}/{LEVELS.length}
          </div>
        </header>

        <main className="px-4 py-4 space-y-4">
          {/* Level picker */}
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {LEVELS.map((l, i) => {
              const locked = l.id > maxUnlocked;
              const passedLvl = l.id < maxUnlocked;
              const active = levelIdx === i;
              const M = modeMeta[l.mode];
              return (
                <button key={l.id} onClick={() => selectLevel(i)} disabled={locked}
                  className={`flex-shrink-0 px-3 py-2 rounded-2xl border-2 font-display font-black text-xs flex items-center gap-1.5 transition ${
                    active ? "bg-info text-white border-transparent"
                    : locked ? "bg-muted/40 border-border text-muted-foreground opacity-60"
                    : "bg-card border-border hover:border-info"
                  }`}>
                  {locked ? <Lock className="w-3 h-3" /> : passedLvl ? <Check className="w-3 h-3 text-success" /> : <M.icon className={`w-3 h-3 ${active ? "text-white" : M.color}`} />}
                  Lvl {l.id}
                </button>
              );
            })}
          </div>

          {/* Level info */}
          <div className="bg-card rounded-2xl border-2 border-border p-3 flex items-center gap-3">
            <div className={`p-2 rounded-xl bg-muted/50 ${Meta.color}`}><Icon className="w-5 h-5" /></div>
            <div className="flex-1 min-w-0">
              <div className="font-display font-black text-sm">Level {level.id} · {level.name}</div>
              <div className="text-[11px] font-bold text-muted-foreground">
                {Meta.label} rejimi · O'tish: {level.passWpm} WPM · {level.passAcc}% aniqlik
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-card rounded-2xl border-2 border-border p-3 text-center"><div className="text-[10px] font-bold text-muted-foreground">Vaqt</div><div className="font-display font-black text-xl">{timeLeft}s</div></div>
            <div className="bg-card rounded-2xl border-2 border-border p-3 text-center"><div className="text-[10px] font-bold text-muted-foreground">WPM</div><div className={`font-display font-black text-xl ${stats.wpm >= level.passWpm ? "text-success" : "text-primary"}`}>{stats.wpm}</div></div>
            <div className="bg-card rounded-2xl border-2 border-border p-3 text-center"><div className="text-[10px] font-bold text-muted-foreground">Aniqlik</div><div className={`font-display font-black text-xl ${stats.accuracy >= level.passAcc ? "text-success" : "text-accent"}`}>{stats.accuracy}%</div></div>
          </div>

          {/* Text display */}
          <div className={`bg-card rounded-2xl border-2 ${streakBroken ? "border-destructive" : "border-border"} p-4 leading-relaxed text-sm ${level.mode === "code" ? "font-mono whitespace-pre-wrap" : "font-mono"}`}>
            {level.text.split("").map((ch, i) => {
              const typed = input[i];
              const cls = typed == null ? "text-muted-foreground" : typed === ch ? "text-primary" : "text-destructive underline bg-destructive/10";
              const isCursor = i === input.length && !done;
              return <span key={i} className={`${cls} ${isCursor ? "border-l-2 border-info animate-pulse" : ""}`}>{ch === "\n" ? "↵\n" : ch}</span>;
            })}
          </div>

          {/* Input / Start */}
          {!startedAt || done ? (
            <button onClick={start} className="w-full btn-3d-green py-3 rounded-2xl font-display font-black">
              {done ? (passed ? "Keyingi urinish" : "Qayta urinish") : "Boshlash"}
            </button>
          ) : (
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Bu yerga yozing..."
              rows={level.mode === "code" ? 5 : 3}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              className="w-full bg-card rounded-2xl border-2 border-primary p-4 font-mono text-sm focus:outline-none resize-none"
            />
          )}

          {/* Result */}
          {done && (
            <div className={`border-2 rounded-2xl p-4 text-center ${passed ? "bg-success/10 border-success/40" : "bg-destructive/10 border-destructive/40"}`}>
              <p className={`font-display font-black text-2xl ${passed ? "text-success" : "text-destructive"}`}>
                {passed ? "✓ O'tildi!" : streakBroken ? "✗ Seriya buzildi" : "✗ O'tilmadi"}
              </p>
              <p className="text-xs font-bold text-muted-foreground mt-1">
                {stats.wpm} WPM · {stats.accuracy}% aniqlik · Talab: {level.passWpm} WPM / {level.passAcc}%
              </p>
              {passed && levelIdx + 1 < LEVELS.length && LEVELS[levelIdx + 1].id <= maxUnlocked && (
                <button onClick={() => selectLevel(levelIdx + 1)}
                  className="mt-3 btn-3d-blue px-4 py-2 rounded-xl font-display font-black text-sm">
                  Keyingi level →
                </button>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default TypingSpeedGame;
