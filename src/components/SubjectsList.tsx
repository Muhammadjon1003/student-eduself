import { useNavigate } from "react-router-dom";
import { ChevronRight, Target } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

export interface SubjectItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  is_active: boolean;
}

export const SAT_SUBJECT: SubjectItem = {
  id: "sat",
  name: "SAT (Digital SAT)",
  description: "Reading & Writing and Math. Diagnostic score estimation and practice",
  icon: "",
  category: "sat",
  is_active: true,
};

interface SubjectsListProps {
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  onSelectSubject?: (subjectId: string) => void;
}

const categories = ["Barchasi", "SAT", "Umumiy", "IT"];

const SubjectsList = ({ selectedCategory, onCategoryChange, onSelectSubject }: SubjectsListProps) => {
  const navigate = useNavigate();

  const { data: subjects } = useQuery({
    queryKey: ["subjects"],
    queryFn: async () => {
      const { data } = await supabase.from("subjects").select("*").eq("is_active", true);
      const list = (data || []) as SubjectItem[];
      // SAT virtual subjectni ro'yxat boshiga qo'shish
      if (!list.some((s) => s.id === "sat")) {
        return [SAT_SUBJECT, ...list];
      }
      return list;
    },
  });

  const filtered = subjects?.filter((s) => {
    if (selectedCategory === "Barchasi") return true;
    if (selectedCategory === "SAT") return s.category === "sat" || s.id === "sat";
    if (selectedCategory === "Umumiy") return s.category === "general";
    if (selectedCategory === "IT") return s.category === "it";
    return true;
  });

  const handleSelect = (subject: SubjectItem) => {
    try {
      localStorage.setItem("selected-subject-id", subject.id);
      window.dispatchEvent(new CustomEvent("subject-selected", { detail: subject.id }));
    } catch {}

    if (onSelectSubject) {
      onSelectSubject(subject.id);
    }

    if (subject.id === "sat") {
      navigate("/");
    } else {
      navigate(`/subjects/${subject.id}`);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="bg-gradient-to-r from-[#006830] via-[#004d24] to-[#0A1F14] text-white rounded-2xl p-6 mb-5 relative overflow-hidden border border-[#3CB84C]/30 shadow-card">
        <div className="relative z-10">
          <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#3CB84C]/20 border border-[#3CB84C]/35 text-emerald-300 text-[11px] font-mono font-bold uppercase mb-2">
            Ta'lim Yo'nalishlari
          </span>
          <h2 className="font-display font-black text-2xl text-white mb-1 tracking-tight">Fanlar</h2>
          <p className="text-xs text-emerald-100/85 font-medium mb-3 max-w-sm">
            Fan tanlang, testlarni yechishni boshlang va bilimingizni rivojlantiring!
          </p>
          <div className="flex gap-2">
            <span className="px-3 py-1 rounded-full bg-[#3CB84C]/20 border border-[#3CB84C]/40 text-emerald-200 text-xs font-mono font-bold">
              {subjects?.length || 0} ta fan
            </span>
          </div>
        </div>
        <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-[#3CB84C]/15 blur-2xl pointer-events-none" />
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => onCategoryChange(cat)}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 ${
              selectedCategory === cat
                ? "bg-gradient-to-r from-[#006830] to-[#3CB84C] text-white shadow-xs"
                : "bg-white dark:bg-[#0F2D1E] border border-[#E5EDE7] dark:border-[#1E4530] text-[#004d24] dark:text-[#F0FDF4] hover:bg-[#F2F7F3] dark:hover:bg-[#0C2418]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Subject cards */}
      <div className="space-y-3">
        {filtered?.map((subject, i) => {
          const isSat = subject.id === "sat";
          return (
            <button
              key={subject.id}
              onClick={() => handleSelect(subject)}
              className={`w-full bg-white dark:bg-[#0F2D1E] rounded-2xl p-4 flex items-center gap-3.5 border shadow-card hover:shadow-hover hover:-translate-y-0.5 transition-all duration-200 group text-left cursor-pointer ${
                isSat
                  ? "border-[#3CB84C]/60 bg-gradient-to-r from-emerald-500/5 via-transparent to-transparent ring-1 ring-[#3CB84C]/25"
                  : "border-[#E5EDE7] dark:border-[#1E4530] hover:border-[#3CB84C]/50"
              }`}
              style={{ animationDelay: `${i * 60}ms`, animation: "slide-up 0.4s ease-out both" }}
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 transition-transform group-hover:scale-105 ${
                  isSat
                    ? "bg-gradient-to-br from-[#006830] via-[#22C55E] to-[#3CB84C] text-white shadow-xs"
                    : "bg-[#3CB84C]/15"
                }`}
              >
                {isSat ? <Target className="w-6 h-6 text-white" /> : subject.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-bold text-[#004d24] dark:text-[#F0FDF4] text-sm tracking-tight group-hover:text-[#006830] dark:group-hover:text-emerald-300 transition-colors">
                    {subject.name}
                  </h3>
                  {isSat && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#3CB84C]/15 text-[#006830] dark:text-[#86efac] border border-[#3CB84C]/30 shrink-0">
                      Yangi
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#5E7A66] dark:text-[#86efac]/75 font-medium line-clamp-1 mt-0.5">
                  {subject.description}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-zinc-400 group-hover:text-[#3CB84C] group-hover:translate-x-1 transition-all shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SubjectsList;
