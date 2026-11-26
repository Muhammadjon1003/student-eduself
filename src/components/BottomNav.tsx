import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faHouse,
  faPuzzlePiece,
  faBullseye,
  faRankingStar,
  faBuildingColumns,
} from "@fortawesome/free-solid-svg-icons";
import { useLanguage } from "@/contexts/LanguageContext";

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const BottomNav = ({ activeTab, onTabChange }: BottomNavProps) => {
  const { t } = useLanguage();
  const tabs = [
    { id: "home", label: t("nav.home"), icon: faHouse },
    { id: "games", label: t("nav.games"), icon: faPuzzlePiece },
    { id: "practice", label: "Mashq", icon: faBullseye, center: true },
    { id: "leaderboard", label: "Reyting", icon: faRankingStar },
    { id: "muassasa", label: t("nav.uni"), icon: faBuildingColumns },
  ];
  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-[#080D1F]/95 backdrop-blur-md border-t border-[#E2E8F5] dark:border-[#1E2B54] shadow-[0_-4px_24px_rgba(0,0,0,0.06)] z-50 transition-all"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="max-w-md mx-auto flex items-center justify-around h-[76px] px-3 pb-1 relative">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;

          if (tab.center) {
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className="relative -mt-6 z-10 flex flex-col items-center group"
              >
                <div
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-500 flex items-center justify-center shadow-[0_6px_20px_rgba(99,102,241,0.38)] transition-transform group-hover:scale-105 active:scale-95 border-2 border-white dark:border-[#080D1F] ${
                    isActive ? "ring-2 ring-indigo-400" : ""
                  }`}
                >
                  <FontAwesomeIcon icon={tab.icon} className="w-6 h-6 text-white" />
                </div>
                <span className="text-[10px] font-mono font-bold text-indigo-700 dark:text-indigo-300 mt-1">
                  {tab.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex flex-col items-center justify-center w-14 h-14 transition-colors duration-200 ${
                isActive
                  ? "text-[#0057E7] dark:text-[#0088FF]"
                  : "text-muted-foreground/75 hover:text-[#0057E7] dark:hover:text-blue-300"
              }`}
            >
              <FontAwesomeIcon
                icon={tab.icon}
                className={`w-5 h-5 mb-1 transition-all duration-200 ${
                  isActive
                    ? "text-[#0057E7] dark:text-[#0088FF]"
                    : "text-zinc-400 dark:text-zinc-500 [&_path]:fill-transparent [&_path]:stroke-current [&_path]:[stroke-width:34]"
                }`}
              />
              <span className="text-[10px] font-bold tracking-tight leading-none">
                {tab.label}
              </span>
              {isActive && (
                <span className="absolute bottom-1 w-6 h-[3px] rounded-full bg-[#0057E7] dark:bg-[#0088FF]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
