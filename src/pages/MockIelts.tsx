import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Loader2, Sparkles, Square, Mic } from "lucide-react";
import MockRunner, { MockRunnerConfig } from "@/components/mock/MockRunner";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type Module = "reading" | "listening" | "writing" | "speaking";

const WRITING_TASK_1 = "You should spend about 20 minutes on this task. The chart below shows the number of international students enrolled in three universities between 2010 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.";
const WRITING_TASK_2 = "You should spend about 40 minutes on this task. 'Some people believe that university education should be free for all students, while others argue that students should pay for their own studies.' Discuss both views and give your own opinion. Write at least 250 words.";

const SPEAKING_PARTS = [
  "Part 1 (4–5 min): Tell me about your hometown. Where is it? What do you like most about it? What would you change if you could?",
  "Part 2 (1–2 min talk after 1 min preparation): Describe a skill you would like to learn. You should say: what the skill is, how you would learn it, how long it would take, and explain why you want to learn it.",
  "Part 3 (4–5 min discussion): Do you think traditional skills are disappearing because of technology? How important is lifelong learning in today's society?",
];

const MockIelts = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { module: moduleParam } = useParams<{ module: string }>();
  const module = (moduleParam || "reading") as Module;

  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [grading, setGrading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  if (module === "reading" || module === "listening") {
    const cfg: MockRunnerConfig = module === "reading"
      ? { title: "IELTS Reading", subtitle: "IELTS Academic", subject: "IELTS Academic Reading", count: 40, minutes: 60, difficulty: 4, style: "ielts-reading", language: "en" }
      : { title: "IELTS Listening", subtitle: "IELTS Academic", subject: "IELTS Academic Listening", count: 40, minutes: 30, difficulty: 4, style: "ielts-listening", language: "en" };
    return <MockRunner config={cfg} backTo="/mock" />;
  }

  const grade = async (task: string) => {
    if (!text.trim()) { toast({ title: "Bo'sh javob", variant: "destructive" }); return; }
    setGrading(true); setFeedback(null);
    const prompt = `IELTS ${module} task:\n${task}\n\nGrade this candidate response on the IELTS 9-band scale. Give: estimated band score, 3 strengths, 3 areas to improve (task response/coherence/lexical/grammar), and a concrete rewrite tip. Reply in Uzbek under 180 words.`;
    try {
      const { data, error } = await supabase.functions.invoke("check-answer", {
        body: { language: (typeof localStorage!=="undefined" && localStorage.getItem("eduself-lang")) || "uz", question: prompt, user_answer: text, accepted_answers: [] },
      });
      if (error) throw error;
      setFeedback(data?.feedback || "AI baho bermadi.");
    } catch (e: any) {
      toast({ title: "Xatolik", description: e?.message, variant: "destructive" });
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

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto pb-24">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate("/mock")} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <p className="text-[10px] font-bold text-muted-foreground uppercase">IELTS Academic</p>
            <h1 className="font-display font-black text-base capitalize">IELTS — {module}</h1>
          </div>
        </header>

        {module === "writing" && (
          <main className="px-4 py-4 space-y-4">
            {[{ label: "Task 1", body: WRITING_TASK_1 }, { label: "Task 2", body: WRITING_TASK_2 }].map((t) => (
              <div key={t.label} className="bg-card rounded-2xl border-2 border-border p-4">
                <p className="text-[11px] font-bold uppercase text-[#c0392b]">{t.label}</p>
                <p className="font-semibold text-sm mt-1">{t.body}</p>
              </div>
            ))}
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={14}
              placeholder="Write your essay here..."
              className="w-full p-3 rounded-2xl border-2 border-border bg-background font-semibold text-sm focus:border-primary focus:outline-none min-h-[280px]" />
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-muted-foreground">{text.trim().split(/\s+/).filter(Boolean).length} ta so'z</span>
              <button onClick={() => grade(WRITING_TASK_1 + "\n\n" + WRITING_TASK_2)} disabled={grading || !text.trim()}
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
            {SPEAKING_PARTS.map((p, i) => (
              <div key={i} className="bg-card rounded-2xl border-2 border-border p-4">
                <p className="text-[11px] font-bold uppercase text-[#c0392b]">Part {i + 1}</p>
                <p className="font-semibold text-sm mt-1">{p}</p>
              </div>
            ))}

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
                  <button onClick={() => setAudioUrl(null)} className="text-xs font-bold text-muted-foreground underline">Qaytadan yozish</button>
                </div>
              )}
              <p className="text-[11px] font-bold text-muted-foreground mt-2">
                {recording ? "Yozilmoqda..." : audioUrl ? "Yozuv tayyor" : "Boshlash uchun bosing"}
              </p>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-muted-foreground">Transcript (AI baho beradi)</label>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6}
                placeholder="Type your speaking transcript..."
                className="mt-1 w-full p-3 rounded-2xl border-2 border-border bg-background font-semibold text-sm focus:border-primary focus:outline-none" />
              <button onClick={() => grade(SPEAKING_PARTS.join("\n"))} disabled={grading || !text.trim()}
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

export default MockIelts;
