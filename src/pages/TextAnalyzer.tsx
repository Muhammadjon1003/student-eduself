import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Sparkles, FileText, Presentation, Copy, Loader2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { extractTextFromFile } from "@/lib/extractText";

interface Analysis {
  summary: string;
  key_points: { title: string; explanation: string }[];
  definitions: { term: string; meaning: string }[];
  takeaways: string[];
}

const TextAnalyzer = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [input, setInput] = useState(() => {
    try {
      const cached = sessionStorage.getItem("pending_analyzer_text");
      if (cached) {
        sessionStorage.removeItem("pending_analyzer_text");
        return cached;
      }
    } catch {}
    return "";
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Analysis | null>(null);
  const [extracting, setExtracting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (f: File) => {
    setExtracting(true);
    try {
      const text = await extractTextFromFile(f);
      if (!text.trim()) {
        toast({ title: "Bo'sh fayl", description: "Matn topilmadi", variant: "destructive" });
      } else {
        setInput(text);
        toast({ title: "Fayl yuklandi ✓", description: `${text.length} ta belgi` });
      }
    } catch (e: any) {
      toast({ title: "Xatolik", description: e?.message || "Faylni o'qib bo'lmadi", variant: "destructive" });
    }
    setExtracting(false);
  };

  const analyze = async () => {
    if (input.trim().length < 50) {
      toast({ title: "Matn juda qisqa", description: "Kamida 50 ta belgi kiriting", variant: "destructive" });
      return;
    }
    // Charge 2 coins (Pro free)
    const { data: charge } = await (supabase as any).rpc("charge_feature", { _feature: "text_analyze" });
    if (!charge?.ok) {
      toast({
        title: "Coin yetarli emas",
        description: `Matn tahlili uchun ${charge?.needed ?? 2} coin kerak. Sizda ${charge?.coins ?? 0} coin.`,
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    setResult(null);
    const { data, error } = await supabase.functions.invoke("analyze-text", {
      body: { language: (typeof localStorage!=="undefined" && localStorage.getItem("eduself-lang")) || "uz", text: input, mode: "analyze" },
    });
    setLoading(false);
    if (error || !data?.analysis) {
      toast({ title: "Xatolik", description: error?.message || "AI javob bermadi", variant: "destructive" });
      return;
    }
    setResult(data.analysis);
  };

  const makeSlides = () => {
    sessionStorage.setItem("slides-source-text", input);
    if (result) sessionStorage.setItem("slides-source-analysis", JSON.stringify(result));
    navigate("/slides");
  };

  const copyAll = () => {
    if (!result) return;
    const text = `${result.summary}\n\nAsosiy qismlar:\n${result.key_points.map((k) => `• ${k.title}: ${k.explanation}`).join("\n")}`;
    navigator.clipboard.writeText(text);
    toast({ title: "Nusxalandi! ✓" });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 flex-1">
            <Sparkles className="w-5 h-5 text-secondary" />
            <h1 className="font-display font-black text-lg">AI Matn tahlili</h1>
          </div>
        </header>

        <main className="px-4 py-6 space-y-4 pb-24">
          <div className="bg-gradient-to-br from-secondary/10 to-primary/10 rounded-2xl p-4 border-2 border-border">
            <div className="flex items-center gap-2 mb-1">
              <FileText className="w-5 h-5 text-primary" />
              <h2 className="font-display font-black text-sm">Matn kiriting</h2>
            </div>
            <p className="text-xs font-semibold text-muted-foreground mb-3">
              Kitob bobi, maqola, ma'ruza yoki konspekt — AI kerakli qismlarni ajratib, tushuntirib beradi.
            </p>
            <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md,text/plain" hidden
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
            <button onClick={() => fileRef.current?.click()} disabled={extracting}
              className="mb-3 btn-3d-gray px-4 py-2 rounded-xl font-display font-black text-xs flex items-center gap-2">
              {extracting ? <><Loader2 className="w-4 h-4 animate-spin" /> O'qilmoqda...</> : <><Upload className="w-4 h-4" /> Fayl yuklash (PDF/DOCX/TXT)</>}
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={10}
              placeholder="Bu yerga matn kiriting..."
              className="w-full p-3 rounded-xl border-2 border-border bg-background font-semibold text-sm focus:border-primary focus:outline-none resize-y min-h-[180px]"
            />
            <div className="flex items-center justify-between mt-2">
              <span className="text-[10px] font-bold text-muted-foreground">
                {input.length} belgi • {input.trim().split(/\s+/).filter(Boolean).length} so'z
              </span>
              <button
                onClick={analyze}
                disabled={loading || input.trim().length < 50}
                className="btn-3d-green px-5 py-2.5 rounded-xl font-display font-black text-xs flex items-center gap-2 disabled:opacity-50"
              >
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Tahlil qilinmoqda...</> : <><Sparkles className="w-4 h-4" /> Tahlil qilish</>}
              </button>
            </div>
          </div>

          {loading && (
            <div className="bg-card rounded-2xl p-8 border-2 border-border text-center">
              <Loader2 className="w-10 h-10 text-primary animate-spin mx-auto mb-3" />
              <p className="font-display font-black text-sm">AI matnni o'qimoqda...</p>
              <p className="text-xs font-semibold text-muted-foreground">Muhim qismlarni ajratyapti</p>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              {/* Actions */}
              <div className="flex gap-2">
                <button onClick={copyAll} className="flex-1 btn-3d-gray px-3 py-2.5 rounded-xl font-display font-black text-xs flex items-center justify-center gap-1">
                  <Copy className="w-4 h-4" /> Nusxalash
                </button>
                <button onClick={makeSlides} className="flex-1 btn-3d-purple px-3 py-2.5 rounded-xl font-display font-black text-xs flex items-center justify-center gap-1">
                  <Presentation className="w-4 h-4" /> Prezentatsiya yaratish
                </button>
              </div>

              {/* Summary */}
              <div className="bg-card rounded-2xl p-4 border-2 border-border">
                <h3 className="font-display font-black text-sm mb-2 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-primary/20 flex items-center justify-center">📝</span>
                  Qisqacha mazmun
                </h3>
                <p className="text-sm font-semibold text-foreground leading-relaxed">{result.summary}</p>
              </div>

              {/* Key points */}
              {result.key_points?.length > 0 && (
                <div className="bg-card rounded-2xl p-4 border-2 border-border">
                  <h3 className="font-display font-black text-sm mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-accent/20 flex items-center justify-center">⭐</span>
                    Muhim qismlar
                  </h3>
                  <div className="space-y-3">
                    {result.key_points.map((kp, i) => (
                      <div key={i} className="border-l-4 border-primary pl-3">
                        <p className="font-display font-black text-sm text-foreground">{i + 1}. {kp.title}</p>
                        <p className="text-xs font-semibold text-muted-foreground mt-0.5 leading-relaxed">{kp.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Definitions */}
              {result.definitions?.length > 0 && (
                <div className="bg-card rounded-2xl p-4 border-2 border-border">
                  <h3 className="font-display font-black text-sm mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-secondary/20 flex items-center justify-center">📖</span>
                    Atamalar
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {result.definitions.map((d, i) => (
                      <div key={i} className="bg-muted/40 rounded-xl p-3">
                        <p className="font-display font-black text-xs text-primary">{d.term}</p>
                        <p className="text-xs font-semibold text-foreground mt-0.5">{d.meaning}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Takeaways */}
              {result.takeaways?.length > 0 && (
                <div className="bg-card rounded-2xl p-4 border-2 border-border">
                  <h3 className="font-display font-black text-sm mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-info/20 flex items-center justify-center">💡</span>
                    Xulosa
                  </h3>
                  <ul className="space-y-1.5">
                    {result.takeaways.map((t, i) => (
                      <li key={i} className="flex gap-2 text-sm font-semibold">
                        <span className="text-primary">✓</span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default TextAnalyzer;
