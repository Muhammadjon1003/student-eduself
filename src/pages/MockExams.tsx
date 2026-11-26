import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Award,
  Globe,
  GraduationCap,
  BookOpen,
  ChevronRight,
  Calculator,
  Atom,
  Languages,
  Landmark,
  FlaskConical,
  Leaf,
  Map,
  Building2,
  ScrollText,
  Mic,
  PenLine,
  Headphones,
  MonitorSmartphone,
  PencilRuler,
  University,
} from "lucide-react";

type CategoryId = "dtm" | "milliy" | "cefr" | "ielts" | "sat";

type ExamItem = { name: string; route: string; icon?: React.ElementType; meta?: string };

type ExamCategory = {
  id: CategoryId;
  name: string;
  description: string;
  icon: React.ElementType;
  bg: string;
  iconBg: string;
  border: string;
  text: string;
  shadow: string;
  buttonBg: string;
  items: ExamItem[];
};

const dtmSubjects: ExamItem[] = [
  { name: "Matematika", route: "/mock/dtm/matematika", icon: Calculator, meta: "30 savol • 60 daq" },
  { name: "Fizika", route: "/mock/dtm/fizika", icon: Atom, meta: "30 savol • 60 daq" },
  { name: "Ona tili va adabiyot", route: "/mock/dtm/ona-tili", icon: Languages, meta: "30 savol • 60 daq" },
  { name: "O'zbekiston tarixi", route: "/mock/dtm/tarix", icon: Landmark, meta: "30 savol • 60 daq" },
  { name: "Kimyo", route: "/mock/dtm/kimyo", icon: FlaskConical, meta: "30 savol • 60 daq" },
  { name: "Biologiya", route: "/mock/dtm/biologiya", icon: Leaf, meta: "30 savol • 60 daq" },
];

const milliySubjects: ExamItem[] = [
  { name: "Fizika", route: "/mock/milliy/fizika", icon: Atom, meta: "45 savol • 2 soat" },
  { name: "Matematika", route: "/mock/milliy/matematika", icon: Calculator, meta: "45 savol • 2 soat" },
  { name: "Geografiya", route: "/mock/milliy/geografiya", icon: Map, meta: "45 savol • 2 soat" },
  { name: "Kimyo", route: "/mock/milliy/kimyo", icon: FlaskConical, meta: "45 savol • 2 soat" },
  { name: "Biologiya", route: "/mock/milliy/biologiya", icon: Leaf, meta: "45 savol • 2 soat" },
  { name: "Ona tili va adabiyot", route: "/mock/milliy/ona-tili", icon: Languages, meta: "45 savol • 2 soat" },
  { name: "Tarix", route: "/mock/milliy/tarix", icon: Landmark, meta: "45 savol • 2 soat" },
  { name: "Rus tili", route: "/mock/milliy/rus-tili", icon: ScrollText, meta: "45 savol • 2 soat" },
];

const cefrLevels: ExamItem[] = [
  { name: "CEFR A2", route: "/mock/cefr/a2", icon: BookOpen, meta: "Reading • Listening • Writing • Speaking" },
  { name: "CEFR B1", route: "/mock/cefr/b1", icon: MonitorSmartphone, meta: "Reading • Listening • Writing • Speaking" },
  { name: "CEFR B2", route: "/mock/cefr/b2", icon: PencilRuler, meta: "Reading • Listening • Writing • Speaking" },
  { name: "CEFR C1", route: "/mock/cefr/c1", icon: University, meta: "Reading • Listening • Writing • Speaking" },
];

const ieltsItems: ExamItem[] = [
  { name: "IELTS Reading", route: "/mock/ielts/reading", icon: BookOpen, meta: "3 passage • 40 savol • 60 daq" },
  { name: "IELTS Listening", route: "/mock/ielts/listening", icon: Headphones, meta: "4 section • 40 savol • 30 daq" },
  { name: "IELTS Writing", route: "/mock/ielts/writing", icon: PenLine, meta: "Task 1 + Task 2 • AI baholash" },
  { name: "IELTS Speaking", route: "/mock/ielts/speaking", icon: Mic, meta: "3 part • AI baholash" },
];

const satItems: ExamItem[] = [
  { name: "SAT Math", route: "/mock/sat/math", icon: Calculator, meta: "44 savol • 70 daq" },
  { name: "SAT Reading & Writing", route: "/mock/sat/rw", icon: BookOpen, meta: "54 savol • 64 daq" },
];

const categories: ExamCategory[] = [
  {
    id: "dtm",
    name: "DTM",
    description: "Davlat test markazi imtihonlari",
    icon: Building2,
    bg: "bg-gradient-to-br from-[#1e3a5f] to-[#2d5aa0]",
    iconBg: "bg-[#ffffff]/20",
    border: "border-[#1e3a5f]/20",
    text: "text-white",
    shadow: "shadow-[0_8px_0_0_#14335c]",
    buttonBg: "bg-[#1e3a5f]",
    items: dtmSubjects,
  },
  {
    id: "milliy",
    name: "Milliy Sertifikat",
    description: "O'zbekiston milliy sertifikat — universitet darajasi",
    icon: Award,
    bg: "bg-gradient-to-br from-[#1a7a4a] to-[#2ecc71]",
    iconBg: "bg-[#ffffff]/20",
    border: "border-[#1a7a4a]/20",
    text: "text-white",
    shadow: "shadow-[0_8px_0_0_#14613a]",
    buttonBg: "bg-[#1a7a4a]",
    items: milliySubjects,
  },
  {
    id: "cefr",
    name: "CEFR Uzbekistan",
    description: "A2 / B1 / B2 / C1 darajalari",
    icon: Globe,
    bg: "bg-gradient-to-br from-[#7b2cbf] to-[#c77dff]",
    iconBg: "bg-[#ffffff]/20",
    border: "border-[#7b2cbf]/20",
    text: "text-white",
    shadow: "shadow-[0_8px_0_0_#5a1d8f]",
    buttonBg: "bg-[#7b2cbf]",
    items: cefrLevels,
  },
  {
    id: "ielts",
    name: "IELTS",
    description: "International English Language Testing",
    icon: FileText,
    bg: "bg-gradient-to-br from-[#c0392b] to-[#e74c3c]",
    iconBg: "bg-[#ffffff]/20",
    border: "border-[#c0392b]/20",
    text: "text-white",
    shadow: "shadow-[0_8px_0_0_#a02d22]",
    buttonBg: "bg-[#c0392b]",
    items: ieltsItems,
  },
  {
    id: "sat",
    name: "SAT",
    description: "Scholastic Assessment Test",
    icon: GraduationCap,
    bg: "bg-gradient-to-br from-[#f39c12] to-[#f1c40f]",
    iconBg: "bg-[#ffffff]/20",
    border: "border-[#f39c12]/20",
    text: "text-[#2c3e50]",
    shadow: "shadow-[0_8px_0_0_#d68910]",
    buttonBg: "bg-[#f39c12]",
    items: satItems,
  },
];

const categoryCardBg: Record<CategoryId, string> = {
  dtm: "bg-[#e8f0f8] hover:bg-[#d6e6f5]",
  milliy: "bg-[#e6f5ed] hover:bg-[#d4ede2]",
  cefr: "bg-[#f3e8ff] hover:bg-[#ecd8ff]",
  ielts: "bg-[#fde8e8] hover:bg-[#fbd5d5]",
  sat: "bg-[#fef5e7] hover:bg-[#fcebd0]",
};

const categoryIconColor: Record<CategoryId, string> = {
  dtm: "text-[#1e3a5f]",
  milliy: "text-[#1a7a4a]",
  cefr: "text-[#7b2cbf]",
  ielts: "text-[#c0392b]",
  sat: "text-[#d68910]",
};

const categoryIconBg: Record<CategoryId, string> = {
  dtm: "bg-[#1e3a5f]/10",
  milliy: "bg-[#1a7a4a]/10",
  cefr: "bg-[#7b2cbf]/10",
  ielts: "bg-[#c0392b]/10",
  sat: "bg-[#f39c12]/10",
};

const MockExams = () => {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<CategoryId | null>(null);
  const cat = categories.find((c) => c.id === selected);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto pb-24">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => (selected ? setSelected(null) : navigate("/"))}
            className="p-2 rounded-xl hover:bg-muted/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <p className="text-[10px] font-bold text-muted-foreground uppercase">
              Mock imtihon
            </p>
            <h1 className="font-display font-black text-base leading-tight">
              {cat ? cat.name : "Imtihon turini tanlang"}
            </h1>
          </div>
        </header>

        {/* CATEGORY LIST SCREEN */}
        {!cat && (
          <main className="px-4 py-4 space-y-3">
            {/* Hero banner */}
            <div className="bg-gradient-to-br from-[#58cc02] to-[#1cb0f6] rounded-3xl p-6 text-center text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-8 -mb-8" />
              <div className="relative z-10">
                <FileText className="w-12 h-12 mx-auto mb-3" />
                <h2 className="font-display font-black text-2xl">Mock imtihonlar</h2>
                <p className="text-sm font-semibold mt-1 opacity-95">
                  Haqiqiy imtihon formatida AI tomonidan yaratilgan testlar
                </p>
              </div>
            </div>

            {/* Category cards */}
            {categories.map((c, idx) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelected(c.id)}
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all active:scale-[0.98] ${categoryCardBg[c.id]} ${c.border} border-2 text-left`}
                  style={{ animationDelay: `${idx * 80}ms` }}
                >
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 ${c.bg} ${c.shadow}`}
                  >
                    <Icon className={`w-7 h-7 ${c.text}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-black text-lg text-foreground truncate">
                      {c.name}
                    </p>
                    <p className="text-xs text-muted-foreground font-semibold truncate">
                      {c.description}
                    </p>
                    <p className="text-[11px] font-bold text-muted-foreground/70 mt-0.5">
                      {c.items.length} ta variant
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                </button>
              );
            })}
          </main>
        )}

        {/* EXAM DETAIL SCREEN */}
        {cat && (
          <main className="px-4 py-4 space-y-3">
            {/* Category header */}
            <div
              className={`${cat.bg} rounded-3xl p-6 ${cat.text} relative overflow-hidden`}
            >
              <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-12 -mt-12" />
              <div className="absolute bottom-0 left-0 w-28 h-28 bg-white/10 rounded-full -ml-10 -mb-10" />
              <div className="relative z-10">
                <div className={`w-14 h-14 rounded-2xl ${cat.iconBg} flex items-center justify-center mb-3`}>
                  <cat.icon className="w-7 h-7" />
                </div>
                <h2 className="font-display font-black text-2xl">{cat.name}</h2>
                <p className="text-sm font-semibold mt-1 opacity-95">
                  {cat.description}
                </p>
              </div>
            </div>

            {/* Exam items */}
            {cat.items.map((ex, idx) => {
              const Icon = ex.icon || FileText;
              return (
                <button
                  key={ex.name + ex.route}
                  onClick={() => navigate(ex.route)}
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl ${categoryCardBg[cat.id]} border-2 ${cat.border} hover:brightness-95 transition-all active:scale-[0.98] text-left`}
                  style={{ animationDelay: `${idx * 60}ms` }}
                >
                  <div
                    className={`w-12 h-12 rounded-xl ${categoryIconBg[cat.id]} flex items-center justify-center flex-shrink-0`}
                  >
                    <Icon className={`w-6 h-6 ${categoryIconColor[cat.id]}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-black text-base text-foreground truncate">
                      {ex.name}
                    </p>
                    {ex.meta && (
                      <p className="text-[11px] font-semibold text-muted-foreground truncate">
                        {ex.meta}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                </button>
              );
            })}

            {/* University prediction CTA */}
            <button
              onClick={() => navigate("/universities")}
              className="w-full mt-4 bg-gradient-to-r from-[#1cb0f6] to-[#58cc02] text-white px-4 py-4 rounded-2xl font-display font-black text-base shadow-[0_4px_0_0_#1899d6] active:shadow-none active:translate-y-[4px] transition-all"
            >
              Universitetga ballingizni baholash →
            </button>
          </main>
        )}
      </div>
    </div>
  );
};

export default MockExams;
