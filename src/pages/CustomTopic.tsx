import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Sparkles, Type, FileText, Upload, Loader2 } from "lucide-react";
import { extractTextFromFile } from "@/lib/extractText";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const CustomTopic = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [mode, setMode] = useState<"topic" | "source">("topic");
  const [topic, setTopic] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [sourceTitle, setSourceTitle] = useState("");
  const [difficulty, setDifficulty] = useState(2);
  const [extracting, setExtracting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const examples = ["Yulduzlar va sayyoralar", "Python dasturlash asoslari", "Ikkinchi jahon urushi", "Inson anatomiyasi", "Ingliz tili grammatikasi"];

  const handleFile = async (f: File) => {
    setExtracting(true);
    try {
      const text = await extractTextFromFile(f);
      if (text.trim().length < 50) {
        toast({ title: "Matn juda qisqa", description: "Fayldan ma'lumot ajratib bo'lmadi", variant: "destructive" });
      } else {
        setSourceText(text);
        if (!sourceTitle) setSourceTitle(f.name.replace(/\.[^.]+$/, ""));
        toast({ title: "Fayl yuklandi ✓", description: `${text.length} ta belgi ajratildi` });
      }
    } catch (e: any) {
      toast({ title: "Xatolik", description: e?.message || "Faylni o'qib bo'lmadi", variant: "destructive" });
    }
    setExtracting(false);
  };

  const start = async () => {
    // Charge for topic generation (2 coins, Pro free)
    const { data: charge } = await (supabase as any).rpc("charge_feature", { _feature: "topic_generate" });
    if (!charge?.ok) {
      toast({
        title: "Coin yetarli emas",
        description: `Mavzu generatsiyasi uchun ${charge?.needed ?? 2} coin kerak. Sizda ${charge?.coins ?? 0} coin.`,
        variant: "destructive",
      });
      return;
    }
    if (mode === "topic") {
      if (!topic.trim()) return;
      sessionStorage.removeItem("custom-source-text");
      navigate(`/test?custom=${encodeURIComponent(topic.trim())}&difficulty=${difficulty}`);
    } else {
      if (sourceText.trim().length < 50) {
        toast({ title: "Matn yetarli emas", description: "Kamida 50 ta belgi kerak", variant: "destructive" });
        return;
      }
      sessionStorage.setItem("custom-source-text", sourceText.slice(0, 12000));
      const subj = sourceTitle.trim() || "Yuklangan matn";
      navigate(`/test?custom=${encodeURIComponent(subj)}&difficulty=${difficulty}&source=1`);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto">
        <header className="sticky top-0 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="font-display font-black text-lg">O'z mavzungiz</h1>
        </header>
        <main className="px-4 py-6 space-y-4">
          <div className="bg-gradient-to-br from-primary/10 to-secondary/10 rounded-3xl p-5 text-center">
            <Sparkles className="w-10 h-10 text-primary mx-auto mb-2" />
            <h2 className="font-display font-black text-xl">AI test yaratuvchi</h2>
            <p className="text-sm text-muted-foreground font-semibold mt-1">Mavzu kiriting yoki o'z matningizni/faylingizni yuklang</p>
          </div>

          {/* Mode tabs */}
          <div className="grid grid-cols-2 gap-2 bg-muted/40 p-1 rounded-2xl">
            <button onClick={() => setMode("topic")}
              className={`h-11 rounded-xl font-display font-black text-xs flex items-center justify-center gap-1 ${mode === "topic" ? "bg-card shadow-card" : "text-muted-foreground"}`}>
              <Type className="w-4 h-4" /> Mavzu
            </button>
            <button onClick={() => setMode("source")}
              className={`h-11 rounded-xl font-display font-black text-xs flex items-center justify-center gap-1 ${mode === "source" ? "bg-card shadow-card" : "text-muted-foreground"}`}>
              <FileText className="w-4 h-4" /> Matn / Fayl
            </button>
          </div>

          {mode === "topic" && (
            <>
              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground">Mavzu</label>
                <input value={topic} onChange={(e) => setTopic(e.target.value)}
                  placeholder="Masalan: Quyosh tizimi"
                  className="mt-1 w-full h-12 px-4 rounded-2xl border-2 border-border bg-background font-semibold focus:border-primary focus:outline-none" />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground">Misollar (bosing)</label>
                <div className="flex gap-2 flex-wrap mt-2">
                  {examples.map((e) => (
                    <button key={e} onClick={() => setTopic(e)} className="px-3 py-1.5 rounded-full bg-card border-2 border-border text-xs font-bold hover:border-primary">
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {mode === "source" && (
            <>
              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground">Sarlavha (ixtiyoriy)</label>
                <input value={sourceTitle} onChange={(e) => setSourceTitle(e.target.value)}
                  placeholder="Masalan: Biologiya bobi 5"
                  className="mt-1 w-full h-12 px-4 rounded-2xl border-2 border-border bg-background font-semibold focus:border-primary focus:outline-none" />
              </div>

              <div>
                <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md,text/plain" hidden
                  onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
                <button onClick={() => fileRef.current?.click()} disabled={extracting}
                  className="w-full btn-3d-gray h-12 rounded-2xl font-display font-black text-xs flex items-center justify-center gap-2">
                  {extracting ? <><Loader2 className="w-4 h-4 animate-spin" /> O'qilmoqda...</> : <><Upload className="w-4 h-4" /> Fayl yuklash (PDF, DOCX, TXT)</>}
                </button>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground">Yoki matn yozing</label>
                <textarea value={sourceText} onChange={(e) => setSourceText(e.target.value)} rows={8}
                  placeholder="Konspekt, kitob bobi yoki maqolani shu yerga joylang..."
                  className="mt-1 w-full p-3 rounded-2xl border-2 border-border bg-background font-semibold text-sm focus:border-primary focus:outline-none resize-y min-h-[160px]" />
                <span className="text-[10px] font-bold text-muted-foreground">{sourceText.length} belgi</span>
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-bold uppercase text-muted-foreground">Qiyinlik darajasi</label>
            <div className="grid grid-cols-5 gap-2 mt-2">
              {[1, 2, 3, 4, 5].map((d) => (
                <button key={d} onClick={() => setDifficulty(d)}
                  className={`h-12 rounded-2xl font-display font-black text-sm ${difficulty === d ? "btn-3d-green" : "bg-card border-2 border-border"}`}>
                  {"⭐".repeat(d)}
                </button>
              ))}
            </div>
          </div>

          <button onClick={start}
            disabled={mode === "topic" ? !topic.trim() : sourceText.trim().length < 50}
            className="w-full btn-3d-purple h-14 rounded-2xl font-display font-black text-base disabled:opacity-50">
            AI test yaratish ✨
          </button>
        </main>
      </div>
    </div>
  );
};

export default CustomTopic;
