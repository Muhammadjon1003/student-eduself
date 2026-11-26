import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2, Sparkles, Download, Loader2 } from "lucide-react";
import PageLoader from "@/components/PageLoader";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Slide {
  title: string;
  subtitle?: string;
  body: string[];
  layout: "title" | "bullets" | "quote" | "stat";
  accent?: string;
}

const palettes = [
  { bg: "from-primary to-primary/60", fg: "text-primary-foreground" },
  { bg: "from-secondary to-secondary/60", fg: "text-primary-foreground" },
  { bg: "from-accent to-accent/60", fg: "text-accent-foreground" },
  { bg: "from-info to-info/60", fg: "text-primary-foreground" },
];

const Slides = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const text = sessionStorage.getItem("slides-source-text");
    if (!text) {
      toast({ title: "Matn topilmadi", description: "Avval matn tahlilidan o'ting", variant: "destructive" });
      navigate("/text-analyzer");
      return;
    }
    const analysis = sessionStorage.getItem("slides-source-analysis");
    (async () => {
      const { data, error } = await supabase.functions.invoke("analyze-text", {
        body: { language: (typeof localStorage!=="undefined" && localStorage.getItem("eduself-lang")) || "uz", text, mode: "slides", analysis: analysis ? JSON.parse(analysis) : null },
      });
      setLoading(false);
      if (error || !data?.slides) {
        toast({ title: "Slayd yaratolmadi", description: error?.message, variant: "destructive" });
        navigate("/text-analyzer");
        return;
      }
      setSlides(data.slides);
    })();
  }, [navigate, toast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") setCurrent((c) => Math.min((slides?.length || 1) - 1, c + 1));
      else if (e.key === "ArrowLeft") setCurrent((c) => Math.max(0, c - 1));
      else if (e.key === "Escape") setFullscreen(false);
      else if (e.key.toLowerCase() === "f") setFullscreen((f) => !f);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slides]);

  if (loading) {
    return (
      <PageLoader text="AI prezentatsiya yaratmoqda..." />
    );
  }

  if (!slides) return null;
  const slide = slides[current];
  const palette = palettes[current % palettes.length];

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(slides, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "presentation.json";
    a.click();
  };

  const SlideView = (
    <div className={`w-full h-full bg-gradient-to-br ${palette.bg} ${palette.fg} flex flex-col justify-center p-8 sm:p-16 relative overflow-hidden`}>
      {/* Decorations */}
      <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/10" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-black/10" />

      <div className="relative z-10 max-w-4xl mx-auto w-full">
        {slide.layout === "title" ? (
          <div className="text-center">
            <Sparkles className="w-10 h-10 mx-auto mb-4 opacity-70" />
            <h1 className="font-display font-black text-3xl sm:text-6xl mb-4 leading-tight">{slide.title}</h1>
            {slide.subtitle && <p className="text-lg sm:text-2xl font-semibold opacity-80">{slide.subtitle}</p>}
          </div>
        ) : slide.layout === "quote" ? (
          <div className="text-center">
            <span className="text-6xl opacity-40">"</span>
            <p className="font-display font-black text-xl sm:text-4xl leading-tight italic">{slide.body[0]}</p>
            {slide.subtitle && <p className="mt-4 text-sm sm:text-lg opacity-80">— {slide.subtitle}</p>}
          </div>
        ) : slide.layout === "stat" ? (
          <div className="text-center">
            <p className="font-display font-black text-5xl sm:text-8xl mb-3">{slide.body[0]}</p>
            <p className="text-lg sm:text-2xl font-semibold opacity-80">{slide.title}</p>
          </div>
        ) : (
          <div>
            <h2 className="font-display font-black text-2xl sm:text-5xl mb-6 leading-tight">{slide.title}</h2>
            <ul className="space-y-3 sm:space-y-4">
              {slide.body.map((b, i) => (
                <li key={i} className="flex gap-3 sm:gap-4 text-base sm:text-2xl font-semibold leading-snug">
                  <span className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/20 flex items-center justify-center font-display font-black text-sm sm:text-lg">
                    {i + 1}
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="absolute bottom-4 left-8 right-8 flex items-center justify-between text-xs sm:text-sm opacity-60 font-bold">
        <span>EduSelf AI</span>
        <span>{current + 1} / {slides.length}</span>
      </div>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 bg-black z-[200] flex items-center justify-center">
        <div className="w-full h-full max-w-[100vw] max-h-[100vh]">{SlideView}</div>
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
          <button onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}
            className="w-10 h-10 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-white disabled:opacity-30">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button onClick={() => setFullscreen(false)} className="px-4 h-10 rounded-full bg-white/20 backdrop-blur text-white font-bold text-xs">
            Chiqish (Esc)
          </button>
          <button onClick={() => setCurrent((c) => Math.min(slides.length - 1, c + 1))} disabled={current === slides.length - 1}
            className="w-10 h-10 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-white disabled:opacity-30">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display font-black text-lg flex-1">Prezentatsiya</h1>
          <button onClick={exportJSON} className="p-2 rounded-xl hover:bg-muted/60" title="Eksport">
            <Download className="w-5 h-5" />
          </button>
          <button onClick={() => setFullscreen(true)} className="btn-3d-purple px-3 py-2 rounded-xl font-display font-black text-xs flex items-center gap-1">
            <Maximize2 className="w-4 h-4" /> Taqdim etish
          </button>
        </header>

        <main className="p-4 space-y-4">
          {/* Main slide */}
          <div className="aspect-video w-full rounded-2xl overflow-hidden border-2 border-border shadow-elevated">
            {SlideView}
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between gap-2">
            <button onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}
              className="btn-3d-gray px-4 py-2 rounded-xl font-display font-black text-xs flex items-center gap-1 disabled:opacity-40">
              <ChevronLeft className="w-4 h-4" /> Oldingi
            </button>
            <span className="font-display font-black text-sm">{current + 1} / {slides.length}</span>
            <button onClick={() => setCurrent((c) => Math.min(slides.length - 1, c + 1))} disabled={current === slides.length - 1}
              className="btn-3d-green px-4 py-2 rounded-xl font-display font-black text-xs flex items-center gap-1 disabled:opacity-40">
              Keyingi <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Thumbnails */}
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {slides.map((s, i) => {
              const p = palettes[i % palettes.length];
              return (
                <button key={i} onClick={() => setCurrent(i)}
                  className={`aspect-video rounded-lg overflow-hidden border-2 transition-all ${i === current ? "border-primary scale-105" : "border-border opacity-70 hover:opacity-100"}`}>
                  <div className={`w-full h-full bg-gradient-to-br ${p.bg} ${p.fg} p-1.5 flex flex-col justify-center`}>
                    <p className="text-[7px] font-display font-black line-clamp-2 leading-tight">{s.title}</p>
                    <p className="text-[6px] mt-0.5 opacity-70">{i + 1}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Slides;
