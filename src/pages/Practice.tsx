import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, Calculator, Target, Sparkles } from "lucide-react";
import StatusBar from "@/components/StatusBar";
import BottomNav from "@/components/BottomNav";
import DesktopSidebar from "@/components/DesktopSidebar";

interface PracticeTopic {
  id: string;
  name: string;
  description: string;
  section: "rw" | "math";
  questionCount: number;
}

const PRACTICE_TOPICS: PracticeTopic[] = [
  {
    id: "boundaries",
    name: "Boundaries",
    description: "Gap chegaralari va qo'shma gaplarni to'g'ri tuzish",
    section: "rw",
    questionCount: 10,
  },
  {
    id: "punctuation",
    name: "Punctuation",
    description: "Vergul, tire, ikki nuqta va nuqtali vergul qoidalari",
    section: "rw",
    questionCount: 10,
  },
  {
    id: "form-sense",
    name: "Form, Structure, and Sense",
    description: "Fe'l zamonlari, ega-kesim mosligi va olmoshlar",
    section: "rw",
    questionCount: 10,
  },
  {
    id: "transitions",
    name: "Transitions",
    description: "Gaplar va fikrlar orasidagi mantiqiy bog'lovchilar",
    section: "rw",
    questionCount: 10,
  },
  {
    id: "words-context",
    name: "Words in Context",
    description: "Gap mazmuniga mos akademik so'z tanlash",
    section: "rw",
    questionCount: 10,
  },
  {
    id: "central-ideas",
    name: "Central Ideas and Details",
    description: "Asosiy g'oya va muhim tafsilotlarni aniqlash",
    section: "rw",
    questionCount: 10,
  },
  {
    id: "polynomials",
    name: "Polynomials & Rational Expressions",
    description: "Ko'phadlar va ratsional ifodalarni soddalashtirish",
    section: "math",
    questionCount: 10,
  },
  {
    id: "quadratics",
    name: "Quadratic Functions",
    description: "Kvadrat funksiyalar, parabola va diskriminant",
    section: "math",
    questionCount: 10,
  },
  {
    id: "exponentials",
    name: "Exponential Functions",
    description: "Ko'rsatkichli o'sish va kamayish modellari",
    section: "math",
    questionCount: 10,
  },
  {
    id: "linear-eq",
    name: "Linear Equations",
    description: "Bir va ikki noma'lumli chiziqli tenglamalar",
    section: "math",
    questionCount: 10,
  },
  {
    id: "ratios",
    name: "Ratios, Percentages & Probability",
    description: "Nisbat, foizlar va ehtimollik masalalari",
    section: "math",
    questionCount: 10,
  },
  {
    id: "trig",
    name: "Right Triangles & Trigonometry",
    description: "To'g'ri burchakli uchburchak va trigonometrik nisbatlar",
    section: "math",
    questionCount: 10,
  },
];

const Practice = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSection = searchParams.get("section");
  const selectedTopic = searchParams.get("topic");

  const [filter, setFilter] = useState<"all" | "rw" | "math">(
    initialSection === "rw" || initialSection === "math" ? initialSection : "all"
  );

  const startTopicPractice = (section: "rw" | "math", topicName: string) => {
    const sectionLabel = section === "rw" ? "Digital SAT Reading & Writing" : "Digital SAT Math";
    navigate(`/test?custom=${encodeURIComponent(`${sectionLabel} — ${topicName}`)}`);
  };

  const filteredTopics = PRACTICE_TOPICS.filter((t) =>
    filter === "all" ? true : t.section === filter
  );

  return (
    <div className="min-h-screen bg-background">
      <DesktopSidebar activeTab="practice" onTabChange={(tab) => navigate(tab === "home" ? "/" : `/${tab}`)} />

      <div className="lg:pl-[25%] w-full flex flex-col min-h-screen">
        <StatusBar />

        <main className="px-4 py-4 pb-24 lg:pb-12 max-w-2xl mx-auto w-full flex-1 space-y-5">
          {/* Header */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="w-10 h-10 rounded-xl bg-white dark:bg-[#0E1733] border border-[#E2E8F5] dark:border-[#1E2B54] flex items-center justify-center text-[#0B1F52] dark:text-[#F0F6FF] hover:border-[#0088FF] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display font-black text-xl sm:text-2xl text-[#0B1F52] dark:text-[#F0F6FF] tracking-tight">
                SAT Mashq (Practice)
              </h1>
              <p className="text-xs text-[#4E6185] dark:text-[#7DD3FC]/80 font-medium">
                Mavzular bo'yicha erkin mashq qiling va xatolarni tuzating
              </p>
            </div>
          </div>

          {/* Highlighted topic card when coming from Mustahkamlash / sub-skill */}
          {selectedTopic && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-[#0057E7]/10 via-[#0088FF]/10 to-[#00B4FF]/10 border border-[#0088FF]/35 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-black uppercase tracking-wider text-[#0057E7] dark:text-[#7DD3FC]">
                  <Target className="w-3.5 h-3.5" />
                  <span>Tanlangan mavzu</span>
                </div>
                <h2 className="font-display font-extrabold text-sm sm:text-base text-[#0B1F52] dark:text-[#F0F6FF] truncate">
                  {selectedTopic}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  startTopicPractice(
                    initialSection === "math" ? "math" : "rw",
                    selectedTopic
                  )
                }
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0057E7] via-[#1E40FF] to-[#0088FF] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-[0_4px_14px_rgba(0,136,255,0.28)] hover:brightness-105 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Mashqni boshlash</span>
              </button>
            </div>
          )}

          {/* Section filter tabs */}
          <div className="flex items-center gap-2">
            {[
              { id: "all", label: "Barchasi" },
              { id: "rw", label: "Reading & Writing", icon: BookOpen },
              { id: "math", label: "Math", icon: Calculator },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id as "all" | "rw" | "math")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? "bg-[#0057E7] text-white shadow-xs"
                      : "bg-white dark:bg-[#0E1733] border border-[#E2E8F5] dark:border-[#1E2B54] text-[#4E6185] dark:text-[#7DD3FC]/80 hover:border-[#0088FF]/50"
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Topic cards */}
          <div className="space-y-2.5">
            {filteredTopics.map((topic) => (
              <div
                key={topic.id}
                onClick={() => startTopicPractice(topic.section, topic.name)}
                className="p-4 rounded-2xl bg-white dark:bg-[#0E1733] border-y-0 border-r-0 border-l-4 border-[#0088FF]/60 hover:border-[#0057E7] shadow-xs hover:bg-[#F2F6FF]/70 dark:hover:bg-[#0B1228] transition-all cursor-pointer flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display font-bold text-sm sm:text-base text-[#0B1F52] dark:text-[#F0F6FF] group-hover:text-[#0057E7] dark:group-hover:text-[#7DD3FC] transition-colors truncate">
                      {topic.name}
                    </h3>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        topic.section === "rw"
                          ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                          : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                      }`}
                    >
                      {topic.section === "rw" ? "Reading & Writing" : "Math"}
                    </span>
                  </div>
                  <p className="text-xs text-[#4E6185] dark:text-[#7DD3FC]/75 font-medium">
                    {topic.description} • {topic.questionCount} ta savol
                  </p>
                </div>
                <div className="w-8 h-8 rounded-xl bg-[#F2F6FF] dark:bg-[#0B1228] flex items-center justify-center text-[#0057E7] dark:text-[#7DD3FC] group-hover:bg-[#0057E7] group-hover:text-white transition-colors shrink-0">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>

      <BottomNav
        activeTab="practice"
        onTabChange={(tab) => {
          if (tab === "home") navigate("/");
          else if (tab === "games") navigate("/games");
          else if (tab === "leaderboard") navigate("/leaderboard");
          else if (tab === "muassasa") navigate("/universities");
        }}
      />
    </div>
  );
};

export default Practice;
