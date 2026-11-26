import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Upload, FileText, ArrowRight, Loader2, BookOpen } from "lucide-react";
import { extractTextFromFile } from "@/lib/extractText";
import { useToast } from "@/hooks/use-toast";

const AiTutorTopicCard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [extracting, setExtracting] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setExtracting(true);
    try {
      const text = await extractTextFromFile(file);
      if (!text || text.trim().length === 0) {
        toast({
          title: "Bo'sh fayl",
          description: "Fayldan matn topilmadi. Boshqa fayl tanlab ko'ring.",
          variant: "destructive",
        });
      } else {
        try {
          sessionStorage.setItem("pending_analyzer_text", text);
        } catch {}
        toast({
          title: "Fayl yuklandi ✓",
          description: "AI Ustoz tahlil sahifasiga yo'naltirilmoqda...",
        });
        navigate("/text-analyzer");
      }
    } catch (err: any) {
      toast({
        title: "Xatolik",
        description: err?.message || "Faylni o'qib bo'lmadi",
        variant: "destructive",
      });
    } finally {
      setExtracting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="bg-white dark:bg-[#0E1733] rounded-2xl p-4 sm:p-4.5 border border-[#E2E8F5] dark:border-[#1E2B54] shadow-card hover:shadow-hover transition-all duration-300 flex flex-col justify-between">
      <div>
        {/* Yuqori qism: Sarlavha va AI belgisi */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0057E7] via-[#00B4FF] to-[#0088FF] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-extrabold text-[#0B1F52] dark:text-[#F0F6FF] text-sm sm:text-base tracking-tight leading-tight">
                O'z mavzuingiz bo'yicha AI Ustoz
              </h3>
              <p className="text-[11px] font-mono font-bold text-[#0057E7] dark:text-[#7DD3FC] uppercase tracking-wide">
                Smart PDF & Mavzu tushuntiruvchi
              </p>
            </div>
          </div>

          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-[#0088FF]/15 text-[#0057E7] dark:text-[#7DD3FC] border border-[#0088FF]/30 shrink-0">
            AI
          </span>
        </div>

        {/* Ta'rif / Tushuntirish matni */}
        <p className="text-xs text-[#4E6185] dark:text-[#7DD3FC]/80 font-medium leading-relaxed mb-3">
          Istalgan darslik, konspekt yoki PDF faylni yuklang — AI Ustoz mavzuni bosqichma-bosqich tushuntiradi, qoidalar konspektini tuzadi va mustahkamlash testlarini yaratadi.
        </p>

        {/* Yashirin fayl kiritish inputi */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.doc,.txt"
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* Tezkor yuklash va boshlash maydoni */}
        <div className="space-y-2">
          {/* 1. PDF yuklash tugmasi */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={extracting}
            className="w-full py-2.5 px-3.5 rounded-xl border border-dashed border-[#0088FF]/50 hover:border-[#0088FF] bg-[#F2F6FF] dark:bg-[#0B1228] hover:bg-[#0088FF]/10 dark:hover:bg-[#162247] text-[#0B1F52] dark:text-[#F0F6FF] flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer group shadow-2xs disabled:opacity-50"
          >
            {extracting ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#0057E7] dark:text-blue-400" />
            ) : (
              <Upload className="w-4 h-4 text-[#0057E7] dark:text-blue-400 group-hover:scale-110 transition-transform" />
            )}
            <span>{extracting ? "Fayl tahlil qilinmoqda..." : "PDF yoki hujjat yuklash"}</span>
          </button>

          {/* 2. Sahifaga to'g'ridan-to'g'ri o'tish tugmasi */}
          <button
            type="button"
            onClick={() => navigate("/text-analyzer")}
            className="w-full py-2 px-3 rounded-xl bg-[#F2F6FF] dark:bg-[#0B1228] hover:bg-[#0088FF]/10 border border-[#E2E8F5] dark:border-[#1E2B54] hover:border-[#0088FF]/40 text-[#0B1F52] dark:text-[#F0F6FF] flex items-center justify-between text-xs font-bold transition-all cursor-pointer group shadow-2xs"
          >
            <div className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#0057E7] dark:text-[#7DD3FC]" />
              <span className="group-hover:text-[#0057E7] dark:group-hover:text-[#7DD3FC] transition-colors">AI Ustoz xonasiga kirish</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-[#0088FF] group-hover:translate-x-0.5 transition-all" />
          </button>
        </div>
      </div>

      {/* Mini imkoniyatlar ro'yxati */}
      <div className="grid grid-cols-3 gap-1 pt-3 mt-3 border-t border-[#E2E8F5] dark:border-[#1E2B54] text-center text-[10px] font-mono text-[#4E6185] dark:text-[#7DD3FC]/70 font-semibold">
        <span className="truncate">PDF tahlil</span>
        <span className="truncate">Konspekt</span>
        <span className="truncate">Testlar</span>
      </div>
    </div>
  );
};

export default AiTutorTopicCard;
