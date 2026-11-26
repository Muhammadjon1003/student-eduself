import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import StatusBar from "../components/StatusBar";
import ProBanner from "../components/ProBanner";
import TestResultCard from "../components/TestResultCard";
import DailyQuests from "../components/DailyQuests";
import SubjectsList from "../components/SubjectsList";
import BottomNav from "../components/BottomNav";
import DesktopSidebar from "../components/DesktopSidebar";
import SkillPath from "../components/SkillPath";
import StreakCard from "../components/StreakCard";
import AiTutorTopicCard from "../components/AiTutorTopicCard";
import { Sparkles } from "lucide-react";

const Index = () => {
  const [activeTab, setActiveTab] = useState("home");
  const [selectedCategory, setSelectedCategory] = useState("Barchasi");
  const navigate = useNavigate();
  const { profile, user } = useAuth();
  const { t } = useLanguage();

  useEffect(() => {
    if (activeTab === "games") { navigate("/games"); setActiveTab("home"); }
    if (activeTab === "practice") { navigate("/practice"); setActiveTab("home"); }
    if (activeTab === "mock") { navigate("/mock"); setActiveTab("home"); }
    if (activeTab === "leaderboard") { navigate("/leaderboard"); setActiveTab("home"); }
    if (activeTab === "muassasa") { navigate("/universities"); setActiveTab("home"); }
  }, [activeTab, navigate]);

  const { data: recentTests } = useQuery({
    queryKey: ["recent-tests", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("test_sessions")
        .select("*, subjects(name)")
        .eq("user_id", user!.id)
        .not("completed_at", "is", null)
        .order("created_at", { ascending: false })
        .limit(3);
      return data || [];
    },
    enabled: !!user,
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar (Faqat Desktop view uchun, mobil qurilmalarda hidden) */}
      <DesktopSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Asosiy kontent maydoni: Desktopda sidebar ekranning 25% kengligini oladi (lg:pl-[25%]) */}
      <div className="lg:pl-[25%] w-full flex flex-col min-h-screen">
        <StatusBar />

        <main className="px-4 py-4 pb-24 lg:pb-12 space-y-4 max-w-md mx-auto lg:max-w-none w-full flex-1 lg:px-6 xl:px-8">
          {activeTab === "home" && (
            <div className="lg:grid lg:grid-cols-[2fr_1fr] lg:gap-6 xl:gap-8 space-y-4 lg:space-y-0 items-start">
              {/* 2-ustun: Fan darslari / Subjects (Ekranning 50% kengligi) */}
              <div className="space-y-4 min-w-0">
                <SkillPath />

                {recentTests?.map((test, i) => (
                <TestResultCard key={test.id}
                  title={`Test #${i + 1}`}
                  subtitle={(test as any).subjects?.name || "Umumiy"}
                  percentage={Number(test.score)}
                  xp={test.correct_answers * 10}
                  status={Number(test.score) >= 60 ? "passed" : "failed"}
                  type="test" />
              ))}
            </div>

            {/* 3-ustun: Kunlik vazifalar, Streak va O'z mavzuingiz bo'yicha AI Ustoz (Ekranning 25% kengligi) */}
            <div className="space-y-4 min-w-0">
              <DailyQuests />
              <StreakCard />
              <AiTutorTopicCard />
            </div>
          </div>
        )}

        {activeTab === "fanlar" && (
          <SubjectsList
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onSelectSubject={(id) => {
              if (id === "sat") {
                setActiveTab("home");
              }
            }}
          />
        )}

        {activeTab === "mock" && null}

        {activeTab === "muassasa" && (
          <button onClick={() => navigate("/universities")}
            className="w-full bg-card rounded-3xl border-2 border-border p-6 shadow-card text-center">
            <span className="text-5xl">🏫</span>
            <h2 className="font-display font-black text-xl mt-3">Universitetlar</h2>
            <p className="text-sm text-muted-foreground font-semibold mt-1">{t("home.uni_desc")}</p>
            <div className="mt-4 btn-3d-green px-8 py-3 rounded-2xl font-extrabold text-sm inline-block">{t("home.view")}</div>
          </button>
        )}
      </main>
    </div>

      {/* Floating AI Tutor button (mobile view da pastki panel ustida; desktopda sidebar da mavjud) */}
      <button
        onClick={() => navigate("/ai-tutor")}
        className="lg:hidden fixed bottom-20 right-4 w-14 h-14 rounded-full bg-gradient-to-br from-[#0057E7] via-[#00B4FF] to-[#0088FF] text-white shadow-[0_6px_22px_rgba(0,136,255,0.45)] hover:scale-105 active:scale-95 flex items-center justify-center z-50 transition-all border-2 border-white dark:border-[#080D1F]"
        aria-label="AI Tutor"
      >
        <Sparkles className="w-6 h-6 text-white" />
      </button>

      {/* Mobile Bottom Navigation (faqat mobile view: lg:hidden) */}
      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};

export default Index;
