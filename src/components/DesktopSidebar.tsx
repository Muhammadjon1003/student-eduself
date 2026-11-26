import { useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  BookOpen,
  Gamepad2,
  FileText,
  GraduationCap,
  Trophy,
  Users,
  ShoppingBag,
  Sparkles,
  Crown,
  ChevronRight,
  Sun,
  Moon,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import logo from "@/assets/eduself-logo.png";

interface DesktopSidebarProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  className?: string;
}

const DesktopSidebar = ({ activeTab = "home", onTabChange, className = "" }: DesktopSidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();
  const { theme, setTheme, canUseDark } = useTheme();
  const { t } = useLanguage();

  const isPro = Boolean(profile?.is_pro && profile.pro_expires_at && new Date(profile.pro_expires_at) > new Date());

  const mainNav = [
    { id: "home", label: t("nav.home"), icon: Home, isHomeTab: true },
    { id: "fanlar", label: t("nav.subjects"), icon: BookOpen, isHomeTab: true },
    { id: "games", label: t("nav.games"), icon: Gamepad2, path: "/games" },
    { id: "mock", label: t("nav.mock"), icon: FileText, path: "/mock" },
    { id: "muassasa", label: t("nav.uni"), icon: GraduationCap, path: "/universities" },
  ];

  const secondaryNav = [
    { id: "leaderboard", label: "Reyting jadvali", icon: Trophy, path: "/leaderboard" },
    { id: "friends", label: "Do'stlar & Battle", icon: Users, path: "/friends" },
    { id: "marketplace", label: "Do'kon", icon: ShoppingBag, path: "/marketplace" },
    { id: "ai-tutor", label: "AI Repetitor", icon: Sparkles, path: "/ai-tutor", badge: "AI" },
  ];

  const handleNavClick = (item: { id: string; path?: string; isHomeTab?: boolean }) => {
    if (item.isHomeTab) {
      if (location.pathname !== "/") {
        navigate("/");
      }
      onTabChange?.(item.id);
      return;
    }
    if (item.path) {
      navigate(item.path);
    }
  };

  const isItemActive = (item: { id: string; path?: string; isHomeTab?: boolean }) => {
    if (item.isHomeTab) {
      return location.pathname === "/" && activeTab === item.id;
    }
    if (item.path) {
      return location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
    }
    return false;
  };

  const toggleTheme = () => {
    if (!canUseDark && theme === "light") {
      navigate("/marketplace");
      return;
    }
    setTheme(theme === "light" ? "dark" : "light");
  };

  const getCleanName = (raw?: string | null): string => {
    if (!raw) return "O'quvchi";
    const name = raw.includes("@") ? raw.split("@")[0] : raw;
    const clean = name.trim().split(/[\s_.-]+/)[0] || "";
    if (clean.length < 2 || /^\d+$/.test(clean) || /^(test|user|idsnfids|demo|admin)$/i.test(clean)) {
      return "O'quvchi";
    }
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  };

  const displayName = getCleanName(profile?.display_name);

  return (
    <aside
      className={`hidden lg:flex flex-col fixed left-0 top-0 bottom-0 w-[25%] bg-white/95 dark:bg-[#080D1F]/95 backdrop-blur-md border-r border-[#E2E8F5] dark:border-[#1E2B54] z-40 p-4 xl:p-6 select-none overflow-y-auto justify-between shadow-[4px_0_24px_rgba(0,0,0,0.02)] transition-all ${className}`}
    >
      {/* Yuqori qism: Brend va Asosiy Menyu */}
      <div className="space-y-6">
        {/* Brand Header */}
        <button
          onClick={() => {
            if (location.pathname !== "/") navigate("/");
            onTabChange?.("home");
          }}
          className="w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-[#F2F6FF] dark:hover:bg-[#0E1733] transition-all text-left group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0057E7] via-[#00B4FF] to-[#0088FF] flex items-center justify-center shadow-xs p-1.5 shrink-0 group-hover:scale-105 transition-transform">
            <img src={logo} alt="EduSelf" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-black text-xl text-[#0057E7] dark:text-[#7DD3FC] tracking-tight leading-none">
                EduSelf
              </span>
              <span className="w-2 h-2 rounded-full bg-[#0088FF] animate-pulse" />
            </div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block mt-0.5">
              LMS Platform
            </span>
          </div>
        </button>

        {/* Asosiy navigatsiya guruhlari */}
        <div className="space-y-4">
          {/* Asosiy bo'lim */}
          <div>
            <p className="px-3 text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#4E6185] dark:text-[#7DD3FC]/70 mb-1.5">
              Asosiy
            </p>
            <nav className="space-y-1">
              {mainNav.map((item) => {
                const active = isItemActive(item);
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl transition-all duration-200 group text-left cursor-pointer ${
                      active
                        ? "bg-[#0088FF]/15 dark:bg-[#0088FF]/25 text-[#0057E7] dark:text-[#7DD3FC] font-black shadow-xs"
                        : "text-[#22402A] dark:text-[#E2E8F0] hover:bg-[#F2F6FF] dark:hover:bg-[#0E1733] hover:text-[#0057E7] dark:hover:text-[#7DD3FC] font-bold"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                          active
                            ? "bg-[#0057E7] dark:bg-[#22c55e] text-white shadow-xs"
                            : "bg-[#F2F6FF] dark:bg-[#0B1228] text-[#4E6185] dark:text-[#7DD3FC]/80 group-hover:bg-[#0088FF]/15 group-hover:text-[#0057E7] dark:group-hover:text-[#7DD3FC]"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-xs sm:text-sm tracking-tight truncate leading-tight">
                        {item.label}
                      </span>
                    </div>
                    {active && <span className="w-2 h-2 rounded-full bg-[#0057E7] dark:bg-[#22c55e]" />}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Hamjamiyat va Bozor bo'limi */}
          <div>
            <p className="px-3 text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#4E6185] dark:text-[#7DD3FC]/70 mb-1.5">
              Hamjamiyat & AI
            </p>
            <nav className="space-y-1">
              {secondaryNav.map((item) => {
                const active = isItemActive(item);
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl transition-all duration-200 group text-left cursor-pointer ${
                      active
                        ? "bg-[#0088FF]/15 dark:bg-[#0088FF]/25 text-[#0057E7] dark:text-[#7DD3FC] font-black shadow-xs"
                        : "text-[#22402A] dark:text-[#E2E8F0] hover:bg-[#F2F6FF] dark:hover:bg-[#0E1733] hover:text-[#0057E7] dark:hover:text-[#7DD3FC] font-bold"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                          active
                            ? "bg-[#0057E7] dark:bg-[#22c55e] text-white shadow-xs"
                            : "bg-[#F2F6FF] dark:bg-[#0B1228] text-[#4E6185] dark:text-[#7DD3FC]/80 group-hover:bg-[#0088FF]/15 group-hover:text-[#0057E7] dark:group-hover:text-[#7DD3FC]"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-xs sm:text-sm tracking-tight truncate leading-tight">
                        {item.label}
                      </span>
                    </div>

                    {item.badge ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-gradient-to-r from-blue-500 to-teal-500 text-white shadow-xs">
                        {item.badge}
                      </span>
                    ) : active ? (
                      <span className="w-2 h-2 rounded-full bg-[#0057E7] dark:bg-[#22c55e]" />
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* Pastki qism: Pro taklifi, Tema o'zgartirish va Profil kartasi */}
      <div className="space-y-2.5 pt-4 border-t border-[#E2E8F5] dark:border-[#1E2B54]">
        {/* Pro Banner Button if not pro */}
        {!isPro ? (
          <button
            onClick={() => navigate("/pro")}
            className="w-full p-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-amber-950 flex items-center justify-between text-xs font-black shadow-xs hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-950 fill-amber-950 shrink-0" />
              <span>Pro obuna olish</span>
            </div>
            <span className="text-[10px] uppercase font-mono tracking-wider opacity-90">Cheksiz →</span>
          </button>
        ) : (
          <div className="px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-between text-xs font-bold text-amber-700 dark:text-amber-300">
            <span className="flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              Pro a'zosi
            </span>
            <span className="text-[10px] font-mono">Faol</span>
          </div>
        )}

        {/* Tema almashtirish tugmasi */}
        <button
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-[#4E6185] dark:text-[#7DD3FC]/80 hover:bg-[#F2F6FF] dark:hover:bg-[#0B1228] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {theme === "dark" ? <Moon className="w-4 h-4 text-amber-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
            <span>{theme === "dark" ? "Qora tema" : "Yorug' tema"}</span>
          </span>
          <span className="text-[10px] font-mono text-muted-foreground">{theme.toUpperCase()}</span>
        </button>

        {/* Profil kartasi */}
        <button
          onClick={() => navigate("/profile")}
          className="w-full p-2.5 rounded-2xl bg-[#F2F6FF] dark:bg-[#0B1228] border border-[#E2E8F5] dark:border-[#1E2B54] hover:border-[#0088FF]/40 hover:scale-[1.01] transition-all flex items-center gap-2.5 text-left cursor-pointer group"
        >
          <div className="relative shrink-0">
            <img
              src={profile?.avatar_url || "/avatars/avatar1.png"}
              alt="Avatar"
              className="w-9 h-9 rounded-xl object-cover border border-[#E2E8F5] dark:border-[#1E2B54]"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "/avatars/avatar1.png";
              }}
            />
            {isPro && (
              <Crown className="w-3 h-3 text-amber-500 fill-amber-500 absolute -top-1 -right-1 drop-shadow-xs" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#0B1F52] dark:text-[#F0F6FF] truncate group-hover:text-[#0057E7] dark:group-hover:text-[#7DD3FC]">
              {displayName}
            </p>
            <p className="text-[10px] text-[#4E6185] dark:text-[#7DD3FC]/70 font-semibold truncate">
              {isPro ? "Pro foydalanuvchi" : `${profile?.total_xp || 0} XP • Daraja ${profile?.level || 1}`}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-[#0057E7] dark:group-hover:text-[#7DD3FC] group-hover:translate-x-0.5 transition-all" />
        </button>
      </div>
    </aside>
  );
};

export default DesktopSidebar;
