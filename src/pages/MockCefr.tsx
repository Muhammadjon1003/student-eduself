import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, Headphones, PenLine, Mic, Loader2, Sparkles, Square } from "lucide-react";
import MockRunner, { MockRunnerConfig } from "@/components/mock/MockRunner";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const LEVELS = ["A2", "B1", "B2", "C1"] as const;
type Level = typeof LEVELS[number];
type Module = "reading" | "listening" | "writing" | "speaking";

const WRITING_TASKS: Record<Level, string> = {
  A2: "Write 60–80 words about your daily routine. Include what time you wake up, what you eat, and how you spend your evening.",
  B1: "Write 120–150 words about an unforgettable trip. Describe where you went, what you did, and why it was memorable.",
  B2: "Write 180–220 words on this topic: 'Some people prefer city life, others prefer the countryside. Discuss both views and give your opinion.'",
  C1: "Write 220–280 words: 'Technology is changing the way we communicate. To what extent do you agree that this change is mostly negative?' Support your argument with examples.",
};

const SPEAKING_TASKS: Record<Level, string> = {
  A2: "Speak 1–2 minutes: Describe your family. Who do you live with? What do they do?",
  B1: "Speak 2 minutes: Describe a hobby you enjoy. Why do you like it? When did you start?",
  B2: "Speak 2–3 minutes: 'Should students learn a foreign language from primary school?' Give arguments for and against.",
  C1: "Speak 3–4 minutes: 'How does social media influence modern relationships, both positively and negatively?' Provide examples.",
};

const MockCefr = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { level: levelParam } = useParams<{ level: string }>();
  const level = (LEVELS.includes((levelParam || "B1").toUpperCase() as Level) ? (levelParam!.toUpperCase() as Level) : "B1");
  const [module, setModule] = useState<Module | null>(null);

  // writing/speaking state
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [grading, setGrading] = useState(false);
  const [recording, setRecording] = useState(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const gradeText = async (kind: "writing" | "speaking") => {
    if (!text.trim()) { toast({ title: "Bo'sh javob", variant: "destructive" }); return; }
    setGrading(true);
    setFeedback(null);
    const task = kind === "writing" ? WRITING_TASKS[level] : SPEAKING_TASKS[level];
    const prompt = `CEFR ${level} ${kind} task:\n${task}\n\nGrade this candidate response on a CEFR-style band scale (0–9). Give: estimated band, 3 strengths, 3 areas to improve, and one concrete rewrite tip. Keep it concise (under 150 words). Reply in Uzbek.`;
    try {
      const { data, error } = await supabase.functions.invoke("check-answer", {
        body: { language: (typeof localStorage!=="undefined" && localStorage.getItem("eduself-lang")) || "uz", question: prompt, user_answer: text, accepted_answers: [] },
      });
      if (error) throw error;
      setFeedback(data?.feedback || "AI baho bermadi.");
    } catch (e: any) {
      toast({ title: "Xatolik", description: e?.message || "AI javobi", variant: "destructive" });
    }
    setGrading(false);
  };

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      recRef.current = mr;
      setRecording(true);
    } catch {
      toast({ title: "Mikrofon ishlatib bo'lmadi", variant: "destructive" });
    }
  };
  const stopRec = () => { recRef.current?.stop(); setRecording(false); };

  // Reading / Listening — use MockRunner
  if (module === "reading" || module === "listening") {
    const cfg: MockRunnerConfig = module === "reading"
      ? { title: `CEFR ${level} — Reading`, subtitle: "CEFR Uzbekistan", subject: `CEFR ${level} English Reading`, count: 13, minutes: 20, difficulty: 3, style: "cefr-reading", language: "en" }
      : { title: `CEFR ${level} — Listening`, subtitle: "CEFR Uzbekistan", subject: `CEFR ${level} English Listening`, count: 10, minutes: 15, difficulty: 3, style: "cefr-listening", language: "en" };
    return <MockRunner config={cfg} backTo={`/mock/cefr/${level.toLowerCase()}`} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto pb-24">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => (module ? setModule(null) : navigate("/mock"))} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <p className="text-[10px] font-bold text-muted-foreground uppercase">CEFR Uzbekistan</p>
            <h1 className="font-display font-black text-base leading-tight">CEFR {level} {module ? `— ${module}` : ""}</h1>
          </div>
        </header>

        {!module && (
          <main className="px-4 py-4 space-y-3">
            {/* Level switcher */}
            <div className="grid grid-cols-4 gap-2">
              {LEVELS.map((lv) => (
                <button key={lv} onClick={() => navigate(`/mock/cefr/${lv.toLowerCase()}`)}
                  className={`h-12 rounded-2xl font-display font-black text-sm ${lv === level ? "btn-3d-purple" : "bg-card border-2 border-border"}`}>
                  {lv}
                </button>
              ))}
            </div>

            <div className="bg-gradient-to-br from-accent/20 to-secondary/20 rounded-3xl p-5">
              <Sparkles className="w-8 h-8 text-primary mb-1" />
              <h2 className="font-display font-black text-lg">CEFR {level} mock imtihon</h2>
              <p className="text-xs font-semibold text-muted-foreground">IELTS uslubidagi 4 modul: Reading, Listening, Writing, Speaking</p>
            </div>

            {[
              { id: "reading" as Module, name: "Reading", icon: BookOpen, info: "13 savol • 20 daqiqa", color: "from-primary to-primary-glow" },
              { id: "listening" as Module, name: "Listening", icon: Headphones, info: "10 savol • 15 daqiqa", color: "from-secondary to-accent" },
              { id: "writing" as Module, name: "Writing", icon: PenLine, info: "1 task • AI baholash", color: "from-accent to-secondary" },
              { id: "speaking" as Module, name: "Speaking", icon: Mic, info: "1 task • Mikrofon yozuv", color: "from-primary to-secondary" },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button key={m.id} onClick={() => { setModule(m.id); setText(""); setFeedback(null); setAudioUrl(null); }}
                  className={`w-full flex items-center gap-3 p-4 rounded-2xl bg-gradient-to-br ${m.color} text-primary-foreground shadow-elevated`}>
                  <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center"><Icon className="w-6 h-6" /></div>
                  <div className="flex-1 text-left">
                    <p className="font-display font-black text-base">{m.name}</p>
                    <p className="text-xs opacity-90 font-semibold">{m.info}</p>
                  </div>
                </button>
              );
            })}
          </main>
        )}

        {module === "writing" && (
          <main className="px-4 py-4 space-y-3">
            <div className="bg-card rounded-2xl border-2 border-border p-4">
              <p className="text-[11px] font-bold uppercase text-muted-foreground">Task</p>
              <p className="font-semibold text-sm mt-1">{WRITING_TASKS[level]}</p>
            </div>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={12}
              placeholder="Write your answer here..."
              className="w-full p-3 rounded-2xl border-2 border-border bg-background font-semibold text-sm focus:border-primary focus:outline-none min-h-[260px]" />
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-muted-foreground">{text.trim().split(/\s+/).filter(Boolean).length} ta so'z</span>
              <button onClick={() => gradeText("writing")} disabled={grading || !text.trim()}
                className="btn-3d-green px-5 py-2.5 rounded-xl font-display font-black text-xs disabled:opacity-50 flex items-center gap-2">
                {grading ? <><Loader2 className="w-4 h-4 animate-spin" /> Baholanmoqda...</> : <><Sparkles className="w-4 h-4" /> AI baholash</>}
              </button>
            </div>
            {feedback && (
              <div className="bg-info/10 border-2 border-info/30 rounded-2xl p-4">
                <p className="text-[11px] font-bold uppercase text-info mb-1">AI fikr-mulohaza</p>
                <p className="text-sm font-semibold whitespace-pre-wrap">{feedback}</p>
              </div>
            )}
          </main>
        )}

        {module === "speaking" && (
          <main className="px-4 py-4 space-y-3">
            <div className="bg-card rounded-2xl border-2 border-border p-4">
              <p className="text-[11px] font-bold uppercase text-muted-foreground">Speaking task</p>
              <p className="font-semibold text-sm mt-1">{SPEAKING_TASKS[level]}</p>
            </div>

            <div className="bg-card rounded-2xl border-2 border-border p-4 text-center">
              {!recording && !audioUrl && (
                <button onClick={startRec} className="btn-3d-purple w-20 h-20 rounded-full flex items-center justify-center mx-auto">
                  <Mic className="w-8 h-8" />
                </button>
              )}
              {recording && (
                <button onClick={stopRec} className="btn-3d-red w-20 h-20 rounded-full flex items-center justify-center mx-auto animate-pulse">
                  <Square className="w-8 h-8" />
                </button>
              )}
              {audioUrl && !recording && (
                <div className="space-y-2">
                  <audio controls src={audioUrl} className="w-full" />
                  <button onClick={() => { setAudioUrl(null); }} className="text-xs font-bold text-muted-foreground underline">
                    Qaytadan yozish
                  </button>
                </div>
              )}
              <p className="text-[11px] font-bold text-muted-foreground mt-2">
                {recording ? "Yozilmoqda..." : audioUrl ? "Yozuv tayyor" : "Boshlash uchun bosing"}
              </p>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-muted-foreground">Yoki javobni yozma yuboring (AI baho beradi)</label>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5}
                placeholder="Type a transcript of your speaking answer..."
                className="mt-1 w-full p-3 rounded-2xl border-2 border-border bg-background font-semibold text-sm focus:border-primary focus:outline-none" />
              <button onClick={() => gradeText("speaking")} disabled={grading || !text.trim()}
                className="mt-2 w-full btn-3d-green h-12 rounded-2xl font-display font-black text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                {grading ? <><Loader2 className="w-4 h-4 animate-spin" /> Baholanmoqda...</> : <><Sparkles className="w-4 h-4" /> AI baholash</>}
              </button>
            </div>

            {feedback && (
              <div className="bg-info/10 border-2 border-info/30 rounded-2xl p-4">
                <p className="text-[11px] font-bold uppercase text-info mb-1">AI fikr-mulohaza</p>
                <p className="text-sm font-semibold whitespace-pre-wrap">{feedback}</p>
              </div>
            )}
          </main>
        )}
      </div>
    </div>
  );
};

export default MockCefr;
