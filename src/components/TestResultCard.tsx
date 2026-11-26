import { CheckCircle2, ChevronRight, Star, XCircle, Sparkles } from "lucide-react";

interface TestResultCardProps {
  title: string;
  subtitle: string;
  percentage: number;
  xp: number;
  status: "passed" | "failed";
  type: "test" | "certificate";
}

const TestResultCard = ({ title, subtitle, percentage, xp, status, type }: TestResultCardProps) => {
  const isPassed = status === "passed";

  return (
    <div className="bg-white dark:bg-[#0F2D1E] rounded-2xl p-4.5 border border-[#E5EDE7] dark:border-[#1E4530] shadow-card hover:shadow-hover transition-all duration-200">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#5E7A66] dark:text-[#86efac] px-2.5 py-0.5 bg-[#3CB84C]/15 border border-[#3CB84C]/30 rounded-full">
          {type === "test" ? "Oxirgi test" : "Sertifikat testi"}
        </span>
      </div>

      <h3 className="font-display font-extrabold text-[#004d24] dark:text-[#F0FDF4] mb-0.5">{title}</h3>
      <p className="text-xs text-[#5E7A66] dark:text-[#86efac]/75 font-medium mb-3">{subtitle}</p>

      <div className="flex items-center gap-4 mb-4">
        {/* Progress Ring */}
        <div className="relative w-16 h-16 shrink-0">
          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 44 44">
            <circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" className="text-zinc-200 dark:text-emerald-950" strokeWidth="4" />
            <circle
              cx="22" cy="22" r="18" fill="none"
              stroke={isPassed ? "#3CB84C" : "#EF4444"}
              strokeWidth="4" strokeLinecap="round"
              strokeDasharray={`${percentage * 1.13} 113`}
              className="transition-all duration-1000 ease-out"
            />
          </svg>
          <span className={`absolute inset-0 flex items-center justify-center text-sm font-mono font-black ${
            isPassed ? "text-[#006830] dark:text-[#86efac]" : "text-red-500"
          }`}>
            {percentage}%
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className={`text-xs font-bold flex items-center gap-1.5 ${
            isPassed ? "text-[#006830] dark:text-[#86efac]" : "text-red-500"
          }`}>
            {isPassed ? <CheckCircle2 className="w-4 h-4 text-[#3CB84C]" /> : <XCircle className="w-4 h-4" />}
            {isPassed ? "Ajoyib natija! 🎉" : "Qayta urinib ko'ring"}
          </span>
          {xp > 0 && (
            <span className="text-xs font-mono font-bold flex items-center gap-1 text-amber-500">
              <Sparkles className="w-3.5 h-3.5" /> +{xp} XP olindi
            </span>
          )}
        </div>
      </div>

      <div className="flex gap-2">
        <button className="flex-1 px-3 py-2.5 rounded-xl border border-[#E5EDE7] dark:border-[#1E4530] bg-[#F2F7F3] dark:bg-[#0C2418] hover:bg-[#E5EDE7] dark:hover:bg-[#1E4530] text-xs font-bold text-[#004d24] dark:text-[#F0FDF4] flex items-center justify-center gap-1 transition-all">
          📊 Tahlil
        </button>
        <button className={`flex-1 px-3 py-2.5 rounded-xl text-xs font-bold uppercase flex items-center justify-center gap-1 transition-all ${
          isPassed
            ? "btn-emerald-primary"
            : "bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-amber-950 font-mono shadow-xs"
        }`}>
          {isPassed ? "Keyingi dars" : "Qayta boshlash"}
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default TestResultCard;
