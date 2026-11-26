import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Target,
  ChevronDown,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface SatSkillPathProps {
  onSwitchSubject?: (id: string) => void;
}

type SubSectionData = {
  id: string;
  name: string;
  description: string;
  percent: number;
};

type SectionData = {
  id: string;
  name: string;
  description: string;
  percent: number;
  isRecommended?: boolean;
  subSections?: SubSectionData[];
};

const getProgressStyle = (percent: number) => {
  if (percent < 30) {
    return {
      bar: "from-[#dc2626] via-[#ef4444] to-[#f87171]",
      text: "text-red-600 dark:text-red-400",
    };
  }
  if (percent < 45) {
    return {
      bar: "from-[#9a3412] via-[#c2410c] to-[#ea580c]",
      text: "text-orange-700 dark:text-orange-400",
    };
  }
  if (percent < 60) {
    return {
      bar: "from-[#d97706] via-[#eab308] to-[#facc15]",
      text: "text-amber-600 dark:text-amber-400",
    };
  }
  if (percent < 70) {
    return {
      bar: "from-[#65a30d] via-[#84cc16] to-[#a3e635]",
      text: "text-lime-600 dark:text-lime-400",
    };
  }
  if (percent < 80) {
    return {
      bar: "from-[#16a34a] via-[#22c55e] to-[#4ade80]",
      text: "text-green-600 dark:text-green-400",
    };
  }
  if (percent < 90) {
    return {
      bar: "from-[#059669] via-[#10b981] to-[#34d399]",
      text: "text-emerald-600 dark:text-emerald-400",
    };
  }
  return {
    bar: "from-[#004d24] via-[#006830] to-[#16a34a]",
    text: "text-[#006830] dark:text-[#86efac]",
  };
};

const SatSkillPath = ({ onSwitchSubject }: SatSkillPathProps) => {
  const navigate = useNavigate();
  const [isEnglishOpen, setIsEnglishOpen] = useState(false);
  const [isMathOpen, setIsMathOpen] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [isMockModalOpen, setIsMockModalOpen] = useState(false);

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => (prev[id] ? {} : { [id]: true }));
  };

  /**
   * Estimates potential SAT section score gain based on current mastery %.
   * Lower mastery yields higher potential gains (e.g. 20% -> +60, 90% -> +10).
   */
  const getPotentialScoreGain = (percent: number): number => {
    const clamped = Math.max(0, Math.min(100, percent));
    return Math.max(10, Math.round(((100 - clamped) * 0.75) / 5) * 5);
  };

  const getWeakestTopic = (sections: SectionData[]) => {
    let weakestName = sections[0]?.name || "";
    let lowest = sections[0]?.percent ?? 50;
    for (const sec of sections) {
      if (sec.subSections?.length) {
        for (const sub of sec.subSections) {
          if (sub.percent < lowest) {
            lowest = sub.percent;
            weakestName = sub.name;
          }
        }
      } else if (sec.percent < lowest) {
        lowest = sec.percent;
        weakestName = sec.name;
      }
    }
    return {
      name: weakestName,
      percent: lowest,
      scoreGain: getPotentialScoreGain(lowest),
    };
  };

  const renderPracticeAction = (
    weakest: { name: string; percent: number; scoreGain: number },
    targetUrl: string
  ) => (
    <div className="pt-3 mt-1 flex items-center justify-between gap-3 border-t border-[#E2E8F5]/70 dark:border-[#1E2B54]/70">
      <div className="min-w-0">
        <p className="text-xs sm:text-sm text-[#33466B] dark:text-[#93C5FD]/90 font-medium leading-relaxed">
          <span className="font-bold text-[#0B1F52] dark:text-[#F0F6FF]">
            {weakest.name}
          </span>{" "}
          bo'yicha SAT balingizni{" "}
          <span className="font-extrabold text-[#0057E7] dark:text-blue-400">
            +{weakest.scoreGain} ballga
          </span>{" "}
          oshiring
        </p>
      </div>
      <button
        type="button"
        onClick={() => navigate(targetUrl)}
        className="px-3.5 py-2 rounded-xl bg-[#0088FF]/15 hover:bg-[#0088FF]/25 text-[#0057E7] dark:text-blue-300 font-extrabold text-xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0 active:scale-95"
      >
        <span>Mustahkamlash</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  // Digital SAT Reading & Writing domains
  const englishSections: SectionData[] = [
    {
      id: "info-ideas",
      name: "Information and Ideas",
      description: "Matn markaziy g'oyasi, dalillar va ilmiy matnlar tahlili",
      percent: 80,
      subSections: [
        { id: "central-ideas", name: "Central Ideas and Details", description: "Asosiy g'oya va muhim tafsilotlarni aniqlash", percent: 92 },
        { id: "evidence", name: "Command of Evidence", description: "Matnli va grafik dalillar bilan ishlash", percent: 76 },
        { id: "inferences", name: "Inferences", description: "Matndan mantiqiy xulosa chiqarish", percent: 72 },
      ],
    },
    {
      id: "craft-structure",
      name: "Craft and Structure",
      description: "Kontekstdagi akademik lug'at, muallif uslubi va tuzilishi",
      percent: 60,
      subSections: [
        { id: "words-context", name: "Words in Context", description: "Gap mazmuniga mos akademik so'z tanlash", percent: 74 },
        { id: "text-structure", name: "Text Structure and Purpose", description: "Matn tuzilishi va muallif maqsadini tushunish", percent: 58 },
        { id: "cross-text", name: "Cross-Text Connections", description: "Ikki matn o'rtasidagi fikrlarni solishtirish", percent: 48 },
      ],
    },
    {
      id: "expression",
      name: "Expression of Ideas",
      description: "Ritorik sintez, gaplarni bog'lash va fikrni tahrirlash",
      percent: 80,
      subSections: [
        { id: "synthesis", name: "Rhetorical Synthesis", description: "Berilgan ma'lumotlarni maqsadga ko'ra birlashtirish", percent: 86 },
        { id: "transitions", name: "Transitions", description: "Gaplar va fikrlar orasidagi mantiqiy bog'lovchilar", percent: 74 },
      ],
    },
    {
      id: "conventions",
      name: "Standard English Conventions",
      description: "Ingliz tili grammatikasi, tinish belgilari va gap tuzilishi",
      percent: 40,
      isRecommended: true,
      subSections: [
        { id: "punctuation", name: "Punctuation", description: "Vergul, tire, ikki nuqta va nuqtali vergul qoidalari", percent: 35 },
        { id: "boundaries", name: "Boundaries", description: "Gap chegaralari va qo'shma gaplarni to'g'ri tuzish", percent: 28 },
        { id: "form-sense", name: "Form, Structure, and Sense", description: "Fe'l zamonlari, ega-kesim mosligi va olmoshlar", percent: 57 },
      ],
    },
  ];

  // Digital SAT Math domains
  const mathSections: SectionData[] = [
    {
      id: "algebra",
      name: "Algebra",
      description: "Chiziqli tenglamalar, tengsizliklar va grafiklar",
      percent: 80,
      subSections: [
        { id: "linear-eq", name: "Linear Equations", description: "Bir va ikki noma'lumli chiziqli tenglamalar", percent: 88 },
        { id: "systems", name: "Systems & Inequalities", description: "Tenglamalar sistemasi va chiziqli tengsizliklar", percent: 72 },
      ],
    },
    {
      id: "advanced-math",
      name: "Advanced Math",
      description: "Kvadrat tenglamalar, funksiyalar va ko'phadlar",
      percent: 40,
      isRecommended: true,
      subSections: [
        { id: "quadratics", name: "Quadratic Functions", description: "Kvadrat funksiyalar, parabola va diskriminant", percent: 46 },
        { id: "polynomials", name: "Polynomials & Rational Expressions", description: "Ko'phadlar va ratsional ifodalarni soddalashtirish", percent: 30 },
        { id: "exponentials", name: "Exponential Functions", description: "Ko'rsatkichli o'sish va kamayish modellari", percent: 44 },
      ],
    },
    {
      id: "problem-solving",
      name: "Problem-Solving & Data Analysis",
      description: "Foizlar, nisbatlar, statistika va ehtimollik",
      percent: 60,
      subSections: [
        { id: "ratios", name: "Ratios, Percentages & Probability", description: "Nisbat, foizlar va ehtimollik masalalari", percent: 68 },
        { id: "data-stats", name: "Data & Statistics", description: "Grafiklar, jadvallar va statistik ko'rsatkichlar", percent: 52 },
      ],
    },
    {
      id: "geometry",
      name: "Geometry and Trigonometry",
      description: "Shakllar yuzasi, hajmi, burchaklar va trigonometriya",
      percent: 60,
      subSections: [
        { id: "area-volume", name: "Area, Volume & Angles", description: "Yuza, hajm, aylana va burchak xossalari", percent: 66 },
        { id: "trig", name: "Right Triangles & Trigonometry", description: "To'g'ri burchakli uchburchak va trigonometrik nisbatlar", percent: 54 },
      ],
    },
  ];

  const renderSectionCard = (sec: SectionData, type: "rw" | "math", extraClass = "") => {
    const isRecommended = sec.isRecommended;
    const practiceBaseUrl = `/practice?section=${type}`;
    const hasSubs = Boolean(sec.subSections?.length);
    const isExpanded = Boolean(expandedSections[sec.id]);

    return (
      <div key={sec.id} className={extraClass}>
        <div
          onClick={() =>
            hasSubs
              ? toggleSection(sec.id)
              : navigate(`${practiceBaseUrl}&topic=${encodeURIComponent(sec.name)}`)
          }
          className={`p-3.5 sm:p-4 rounded-2xl transition-all cursor-pointer group space-y-3 ${
            isRecommended
              ? "border-y-0 border-r-0 border-l-4 border-[#0088FF] bg-white dark:bg-[#0E1733] hover:bg-[#F2F6FF]/60 dark:hover:bg-[#0B1228]/60"
              : "border-y-0 border-r-0 border-l-2 border-[#0088FF]/40 hover:border-l-4 hover:border-[#0088FF] bg-white dark:bg-[#0E1733] hover:bg-[#F2F6FF]/60 dark:hover:bg-[#0B1228]/60"
          }`}
        >
          {isRecommended ? (
            <div className="space-y-1.5">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-[#0088FF]/25 text-[#0057E7] dark:text-[#7DD3FC]">
                  <Target className="w-3 h-3 text-[#0057E7] dark:text-[#7DD3FC]" />
                  <span>Tavsiya etiladi</span>
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="font-display font-extrabold text-sm sm:text-base text-[#0B1F52] dark:text-[#F0F6FF] tracking-tight truncate">
                    {sec.name}
                  </h4>
                  <p className="text-[11px] sm:text-xs text-[#4E6185] dark:text-[#7DD3FC]/75 font-medium mt-0.5 leading-snug">
                    {sec.description}
                  </p>
                </div>
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[#4E6185] dark:text-[#7DD3FC] transition-all shrink-0 ${hasSubs && isExpanded ? "rotate-180 text-[#0088FF]" : ""}`}>
                  {hasSubs ? <ChevronDown className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h4 className="font-display font-bold text-sm sm:text-base text-[#0B1F52] dark:text-[#F0F6FF] tracking-tight group-hover:text-[#0057E7] dark:group-hover:text-[#7DD3FC] transition-colors truncate">
                  {sec.name}
                </h4>
                <p className="text-[11px] sm:text-xs text-[#4E6185] dark:text-[#7DD3FC]/75 font-medium mt-0.5 leading-snug">
                  {sec.description}
                </p>
              </div>
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 group-hover:text-[#0088FF] transition-all shrink-0 ${hasSubs && isExpanded ? "rotate-180 text-[#0088FF]" : ""}`}>
                {hasSubs ? <ChevronDown className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </div>
            </div>
          )}

          {/* Continuous single progress bar with percent */}
          <div className="w-full flex items-center gap-3">
            <div className="flex-1 h-3 bg-[#E2E8F5] dark:bg-[#153824] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${getProgressStyle(sec.percent).bar} transition-all duration-700 ease-out`}
                style={{ width: `${sec.percent}%` }}
              />
            </div>
            <span className={`font-mono font-extrabold text-xs sm:text-sm w-10 text-right shrink-0 ${getProgressStyle(sec.percent).text}`}>
              {sec.percent}%
            </span>
          </div>
        </div>

        {/* Nested sub-branches (smaller sections & smaller continuous progress bars with L-shape lines) */}
        {hasSubs && (
          <div
            className={`grid transition-all duration-300 ease-in-out ${
              isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              <div className="pt-2 pb-0.5 relative pl-1 sm:pl-2">
                <div className="absolute left-[14px] sm:left-[20px] top-0 h-2 w-[2px] bg-[#0088FF]/70" />
                <div className="space-y-2">
                  {sec.subSections!.map((sub, idx) => {
                    const isSubLast = idx === sec.subSections!.length - 1;
                    return (
                      <div key={sub.id} className="relative flex items-center group/sub">
                        <div className="relative w-6 sm:w-7 shrink-0 self-stretch pointer-events-none">
                          {!isSubLast && (
                            <div className="absolute left-2.5 sm:left-3 top-0 -bottom-2 w-[2px] bg-[#0088FF]/70" />
                          )}
                          {isSubLast && (
                            <div className="absolute left-2.5 sm:left-3 top-0 h-[calc(50%+1px)] w-[2px] bg-[#0088FF]/70" />
                          )}
                          <div className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-[1px] right-0 h-[2px] bg-[#0088FF]/70" />
                        </div>

                        <div
                          onClick={() =>
                            navigate(`${practiceBaseUrl}&topic=${encodeURIComponent(sub.name)}`)
                          }
                          className="flex-1 min-w-0 p-2.5 sm:p-3 rounded-xl transition-all cursor-pointer space-y-2 border-y-0 border-r-0 border-l-2 border-[#0088FF]/35 hover:border-l-4 hover:border-[#0088FF] bg-white dark:bg-[#0E1733] hover:bg-[#F2F6FF]/60 dark:hover:bg-[#0B1228]/60"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h5 className="font-display font-semibold text-xs sm:text-sm text-[#0B1F52] dark:text-[#F0F6FF] tracking-tight group-hover/sub:text-[#0057E7] dark:group-hover/sub:text-[#7DD3FC] transition-colors truncate">
                                {sub.name}
                              </h5>
                              <p className="text-[10px] sm:text-[11px] text-[#4E6185] dark:text-[#7DD3FC]/70 font-medium mt-0.5 leading-snug">
                                {sub.description}
                              </p>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover/sub:text-[#0088FF] group-hover/sub:translate-x-0.5 transition-all shrink-0 mt-0.5" />
                          </div>
                          <div className="w-full flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-[#E2E8F5]/80 dark:bg-[#153824]/80 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full bg-gradient-to-r ${getProgressStyle(sub.percent).bar} transition-all duration-700 ease-out`}
                                style={{ width: `${sub.percent}%` }}
                              />
                            </div>
                            <span className={`font-mono font-bold text-[10px] w-7 text-right shrink-0 ${getProgressStyle(sub.percent).text}`}>
                              {sub.percent}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderRwTreeItem = (sec: SectionData, isLast: boolean) => {
    const branchTop = sec.isRecommended ? "top-16" : "top-12";
    const lastStemHeight = sec.isRecommended ? "h-[calc(4rem+1.25px)]" : "h-[calc(3rem+1.25px)]";

    return (
      <div key={sec.id} className="relative flex items-stretch group">
        {/* L-shaped connector branch (no points, continuous gap-free lines) */}
        <div className="relative w-7 sm:w-8 shrink-0 self-stretch pointer-events-none">
          {/* Continuous vertical trunk spanning across the space-y-3 (12px) gap */}
          {!isLast && (
            <div className="absolute left-3 sm:left-3.5 top-0 -bottom-3 w-[2.5px] bg-[#0088FF]" />
          )}

          {/* Vertical trunk from top to horizontal branch for the last item (L-shape) */}
          {isLast && (
            <div className={`absolute left-3 sm:left-3.5 top-0 ${lastStemHeight} w-[2.5px] bg-[#0088FF]`} />
          )}

          {/* Horizontal branch of L-shape: anchored to the domain card center */}
          <div className={`absolute left-3 sm:left-3.5 ${branchTop} -translate-y-[1.25px] right-0 h-[2.5px] bg-[#0088FF]`} />
        </div>

        {renderSectionCard(sec, "rw", "flex-1 min-w-0")}
      </div>
    );
  };

  return (
    <div className="bg-white dark:bg-[#0E1733] rounded-3xl p-5 sm:p-6 border border-[#E2E8F5] dark:border-[#1E2B54] shadow-card hover:shadow-hover transition-all duration-300 space-y-6">
      {/* 1ST HEADER: SAT Lessons & Parallel to it: Estimation of student's score in range */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F5] dark:border-[#1E2B54]">
        <div>
          <h2 className="font-display font-black text-xl sm:text-2xl text-[#0B1F52] dark:text-[#F0F6FF] tracking-tight">
            SAT darslari
          </h2>
          <p className="text-xs text-[#4E6185] dark:text-[#7DD3FC]/80 font-medium mt-0.5">
            Shaxsiy tahlil va diagnostika asosida o'quv yo'li
          </p>
        </div>

        {/* PARALLEL TO HEADER: Estimation of student's score in range */}
        <div className="bg-white dark:bg-[#0E1733] py-1 rounded-2xl sm:text-right shrink-0">
          <div>
            <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#4E6185] dark:text-[#7DD3FC]/70 block">
              Taxminiy ball oralig'i
            </span>
            <div className="flex items-baseline gap-1.5 sm:justify-end mt-0.5">
              <span className="text-xl sm:text-2xl font-black font-mono tracking-tight bg-gradient-to-r from-[#0057E7] via-[#00B4FF] to-[#0088FF] bg-clip-text text-transparent">
                1300 – 1340
              </span>
              <span className="text-[11px] font-mono font-bold text-muted-foreground">/ 1600</span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 1: ENGLISH (READING & WRITING) - COLLAPSIBLE, DEFAULT HIDDEN */}
      <div className="space-y-1 pt-1">
        <button
          type="button"
          onClick={() => {
            setIsEnglishOpen((prev) => {
              if (!prev) setIsMathOpen(false);
              return !prev;
            });
          }}
          className="w-full flex items-center justify-between gap-3 p-2 -mx-2 rounded-2xl hover:bg-[#F2F6FF] dark:hover:bg-[#0B1228] transition-colors cursor-pointer text-left group"
        >
          <div className="flex flex-col text-left leading-tight shrink-0">
            <span className="font-display font-extrabold text-[#0B1F52] dark:text-[#F0F6FF] text-sm sm:text-base tracking-tight">
              Reading and
            </span>
            <span className="font-display font-extrabold text-[#0B1F52] dark:text-[#F0F6FF] text-sm sm:text-base tracking-tight">
              Writing
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] sm:text-xs font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full whitespace-nowrap">
              Taxminiy: 640 – 660 / 800
            </span>
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[#4E6185] dark:text-[#7DD3FC] transition-transform duration-300 ${isEnglishOpen ? "rotate-180" : ""}`}>
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        </button>

        {/* SAT English sections (smooth collapsible animation) */}
        <div
          className={`grid transition-all duration-300 ease-in-out ${
            isEnglishOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0 pointer-events-none"
          }`}
        >
          <div className="overflow-hidden">
            <div className="pt-2 pb-1 relative">
              {/* Top stem connecting from Reading & Writing header to first L-branch */}
              <div className="absolute left-3 sm:left-3.5 top-0 h-2 w-[2.5px] bg-[#0088FF]" />
              <div className="space-y-3">
                {englishSections.map((sec, idx) =>
                  renderRwTreeItem(sec, idx === englishSections.length - 1)
                )}
              </div>
            </div>
          </div>
        </div>
        {renderPracticeAction(
          getWeakestTopic(englishSections),
          `/practice?section=rw&topic=${encodeURIComponent(getWeakestTopic(englishSections).name)}`
        )}
      </div>

      {/* SECTION 2: MATH - COLLAPSIBLE, DEFAULT HIDDEN */}
      <div className="space-y-1 pt-4 border-t border-[#E2E8F5] dark:border-[#1E2B54]">
        <button
          type="button"
          onClick={() => {
            setIsMathOpen((prev) => {
              if (!prev) setIsEnglishOpen(false);
              return !prev;
            });
          }}
          className="w-full flex items-center justify-between gap-3 p-2 -mx-2 rounded-2xl hover:bg-[#F2F6FF] dark:hover:bg-[#0B1228] transition-colors cursor-pointer text-left group"
        >
          <h3 className="font-display font-extrabold text-[#0B1F52] dark:text-[#F0F6FF] text-sm sm:text-base tracking-tight text-left shrink-0">
            Math
          </h3>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] sm:text-xs font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full whitespace-nowrap">
              Taxminiy: 660 – 680 / 800
            </span>
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[#4E6185] dark:text-[#7DD3FC] transition-transform duration-300 ${isMathOpen ? "rotate-180" : ""}`}>
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        </button>

        {/* SAT Math sections (smooth collapsible animation) */}
        <div
          className={`grid transition-all duration-300 ease-in-out ${
            isMathOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0 pointer-events-none"
          }`}
        >
          <div className="overflow-hidden">
            <div className="space-y-2.5 pt-2 pb-1">
              {mathSections.map((sec) => renderSectionCard(sec, "math"))}
            </div>
          </div>
        </div>
        {renderPracticeAction(
          getWeakestTopic(mathSections),
          `/practice?section=math&topic=${encodeURIComponent(getWeakestTopic(mathSections).name)}`
        )}
      </div>

      {/* FOOTER ACTIONS: SAT Mock Exam Modal Trigger */}
      <div className="pt-5 mt-2 border-t border-[#E2E8F5]/70 dark:border-[#1E2B54]/70 flex justify-end">
        <button
          type="button"
          onClick={() => setIsMockModalOpen(true)}
          className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0057E7] via-[#1E40FF] to-[#0088FF] hover:brightness-105 active:scale-[0.98] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(0,136,255,0.28)] transition-all cursor-pointer"
        >
          <Target className="w-3.5 h-3.5 text-blue-200" />
          <span>SAT Mock testini boshlash</span>
        </button>

        {/* SAT Mock Selection Modal (compact, centered, floating) */}
        <Dialog open={isMockModalOpen} onOpenChange={setIsMockModalOpen}>
          <DialogContent className="w-[calc(100%-3rem)] max-w-[360px] bg-white dark:bg-[#0E1733] border border-[#E2E8F5] dark:border-[#1E2B54] rounded-3xl p-4 sm:p-5 shadow-card">
            <DialogHeader className="text-left space-y-1 pb-1.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0088FF]/15 border border-[#0088FF]/30 flex items-center justify-center text-[#0057E7] dark:text-blue-400 shrink-0">
                  <Target className="w-4.5 h-4.5" />
                </div>
                <div>
                  <DialogTitle className="font-display font-black text-base text-[#0B1F52] dark:text-[#F0F6FF] tracking-tight">
                    Digital SAT Mock testini boshlash
                  </DialogTitle>
                  <DialogDescription className="text-[11px] sm:text-xs text-[#4E6185] dark:text-[#7DD3FC]/80 font-medium">
                    Bo'limni tanlang yoki to'liq testni topshiring.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-2 pt-1">
              {/* Reading & Writing Option */}
              <button
                type="button"
                onClick={() => {
                  setIsMockModalOpen(false);
                  navigate("/mock/sat/rw");
                }}
                className="w-full p-3 rounded-2xl border border-[#E2E8F5] dark:border-[#1E2B54] bg-[#F8FAF9] dark:bg-[#0B1228] hover:border-[#0088FF] hover:bg-[#0088FF]/10 dark:hover:bg-[#162247] text-left transition-all cursor-pointer shadow-2xs group flex items-center justify-between gap-2.5"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display font-bold text-xs sm:text-sm text-[#0B1F52] dark:text-[#F0F6FF] group-hover:text-[#0057E7] dark:group-hover:text-blue-300">
                      Reading & Writing
                    </span>
                    <span className="text-[9px] font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded-full">
                      54 ta savol
                    </span>
                  </div>
                  <p className="text-[11px] text-[#4E6185] dark:text-[#7DD3FC]/75 font-medium">
                    64 daqiqa • Ikkita 32 daqiqalik modul
                  </p>
                </div>
                <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#0E1733] border border-[#E2E8F5] dark:border-[#1E2B54] flex items-center justify-center text-[#4E6185] dark:text-[#7DD3FC] group-hover:text-[#0057E7] dark:group-hover:text-blue-400 group-hover:border-[#0088FF]/50 transition-colors shrink-0">
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>

              {/* Math Option */}
              <button
                type="button"
                onClick={() => {
                  setIsMockModalOpen(false);
                  navigate("/mock/sat/math");
                }}
                className="w-full p-3 rounded-2xl border border-[#E2E8F5] dark:border-[#1E2B54] bg-[#F8FAF9] dark:bg-[#0B1228] hover:border-[#0088FF] hover:bg-[#0088FF]/10 dark:hover:bg-[#162247] text-left transition-all cursor-pointer shadow-2xs group flex items-center justify-between gap-2.5"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display font-bold text-xs sm:text-sm text-[#0B1F52] dark:text-[#F0F6FF] group-hover:text-[#0057E7] dark:group-hover:text-blue-300">
                      Math
                    </span>
                    <span className="text-[9px] font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded-full">
                      44 ta savol
                    </span>
                  </div>
                  <p className="text-[11px] text-[#4E6185] dark:text-[#7DD3FC]/75 font-medium">
                    70 daqiqa • Ikkita 35 daqiqalik modul
                  </p>
                </div>
                <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#0E1733] border border-[#E2E8F5] dark:border-[#1E2B54] flex items-center justify-center text-[#4E6185] dark:text-[#7DD3FC] group-hover:text-[#0057E7] dark:group-hover:text-blue-400 group-hover:border-[#0088FF]/50 transition-colors shrink-0">
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>

              {/* Full SAT Mock Option */}
              <button
                type="button"
                onClick={() => {
                  setIsMockModalOpen(false);
                  navigate("/mock/sat/full");
                }}
                className="w-full p-3 rounded-2xl border-2 border-[#0088FF] bg-[#0088FF]/10 dark:bg-[#162247]/80 hover:bg-[#0088FF]/20 text-left transition-all cursor-pointer shadow-2xs group flex items-center justify-between gap-2.5"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display font-black text-xs sm:text-sm text-[#0057E7] dark:text-blue-300">
                      To'liq Digital SAT Mock
                    </span>
                    <span className="text-[8px] font-mono font-bold bg-[#0088FF] text-white px-1.5 py-0.5 rounded-full uppercase">
                      Rasmiy
                    </span>
                  </div>
                  <p className="text-[11px] text-[#33466B] dark:text-[#93C5FD]/80 font-semibold">
                    98 ta savol • Tanaffus bilan 134 daqiqa
                  </p>
                </div>
                <div className="w-7 h-7 rounded-lg bg-[#0088FF] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default SatSkillPath;
