import { useState } from "react";
import { User, Moon, Sun, Flame, Heart, Zap, Crown, X } from "lucide-react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCoins } from "@fortawesome/free-solid-svg-icons";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/eduself-logo.png";
import CoinPurchaseDialog from "./CoinPurchaseDialog";

const StatusBar = () => {
  const navigate = useNavigate();
  const { profile, user, refreshProfile, refillHeartsWithGems } = useAuth();
  const { t } = useLanguage();
  const { theme, setTheme, canUseDark } = useTheme();
  const { toast } = useToast();

  const [heartsModalOpen, setHeartsModalOpen] = useState(false);
  const [coinDialogOpen, setCoinDialogOpen] = useState(false);

  const streakDays = profile?.streak_days || 0;
  const coinsCount = profile?.coins ?? profile?.gems ?? 0;
  const heartsCount = profile?.hearts ?? 5;
  const isPro = Boolean(profile?.is_pro && profile.pro_expires_at && new Date(profile.pro_expires_at) > new Date());

  const handleRefill = async (): Promise<{ ok: boolean; message?: string }> => {
    try {
      const { error } = await (supabase as any).rpc("refill_hearts_with_coin");
      if (error) {
        if ((profile?.gems ?? 0) >= 1) {
          await refillHeartsWithGems();
          return { ok: true, message: "1 coin yechildi. Jonlar 5/5 💚" };
        }
        return { ok: false, message: error.message.includes("not enough") ? "Coin yetarli emas" : error.message };
      }
      await refreshProfile();
      return { ok: true, message: isPro ? "Pro orqali bepul to'ldirildi 💚" : "1 coin yechildi. Jonlar 5/5 💚" };
    } catch {
      await refillHeartsWithGems();
      return { ok: true, message: "Jonlar 5/5 to'ldirildi 💚" };
    }
  };

  const handleProRefill = async () => {
    try {
      await (supabase as any).rpc("refill_hearts_with_coin");
    } catch {}
    await refreshProfile();
    toast({ title: "Jonlar to'ldirildi! 💚", description: "Pro foydalanuvchilar uchun bepul" });
    setHeartsModalOpen(false);
  };

  const { data: unreadCount } = useQuery({
    queryKey: ["unread-notifs", user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from("notifications").select("id", { count: "exact", head: true })
        .eq("user_id", user!.id).eq("is_read", false);
      return count || 0;
    },
    enabled: !!user,
    refetchInterval: 30000,
  });

  const toggleTheme = () => {
    if (!canUseDark && theme === "light") {
      navigate("/marketplace");
      return;
    }
    setTheme(theme === "light" ? "dark" : "light");
  };

  // Foydalanuvchi ismini chiroyli formatlash (xom username yoki test identifikatorlar o'rniga muloyim 'Salom!' chiqariladi)
  const getGreeting = () => {
    const raw = profile?.display_name?.trim();
    if (!raw) return "Salom! 👋";
    const name = raw.includes("@") ? raw.split("@")[0] : raw;
    const firstWord = name.trim().split(/[\s_.-]+/)[0] || "";
    if (
      firstWord.length < 2 ||
      /^\d+$/.test(firstWord) ||
      /^(test|user|idsnfids|demo|admin|student)$/i.test(firstWord) ||
      (!/[aeiouy]/i.test(firstWord) && firstWord.length > 4)
    ) {
      return "Salom! 👋";
    }
    const cleanName = firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
    return `Salom, ${cleanName}! 👋`;
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-[#080D1F]/95 backdrop-blur-md border-b border-[#E2E8F5] dark:border-[#1E2B54] navbar-flowing-line transition-all">
        <div className="w-full px-4 lg:px-6 xl:px-8 py-2.5 sm:py-3">
          <div className="flex items-center justify-between gap-3">
            {/* Brand (Mobile view da logotip va brend, Desktop view da esa sidebar mavjudligi sababli salomlashish ko'rinadi) */}
            <button onClick={() => navigate("/")} className="lg:hidden flex items-center gap-2 group text-left cursor-pointer">
              <div className="w-9 h-9 flex items-center justify-center transition-transform group-hover:scale-95 overflow-hidden">
                <img src={logo} alt="EduSelf" className="w-full h-full object-contain" />
              </div>
              <span className="font-mono font-black text-xl sm:text-2xl text-[#0057E7] dark:text-[#7DD3FC] tracking-tight group-hover:text-[#0088FF] transition-colors leading-none">
                EduSelf
              </span>
            </button>

            {/* Desktop Dashboard Greeting */}
            <div className="hidden lg:flex items-center gap-2.5">
              <span className="font-display font-black text-base xl:text-lg text-[#0B1F52] dark:text-[#F0F6FF] tracking-tight">
                Boshqaruv paneli
              </span>
              <span className="text-xs text-[#4E6185] dark:text-[#7DD3FC]/80 font-bold">
                • {getGreeting()}
              </span>
            </div>

            {/* Right Badges & Profile */}
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              {/* Green Heart Badge (Jonlar - Yashil yurak bilan) */}
              <button
                onClick={() => setHeartsModalOpen(true)}
                title="Jonlar (Hearts)"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-[#0088FF]/10 dark:bg-[#0088FF]/20 border border-[#0088FF]/35 text-[#0057E7] dark:text-[#7DD3FC] font-mono font-bold text-xs sm:text-sm shadow-xs hover:scale-105 active:scale-95 transition-all cursor-pointer group"
              >
                <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0088FF] fill-[#0088FF] group-hover:scale-110 transition-transform drop-shadow-[0_2px_4px_rgba(0,136,255,0.3)] shrink-0" />
                <span>{isPro ? "∞" : `${heartsCount}/5`}</span>
              </button>

              {/* Coin Badge */}
              <button
                onClick={() => navigate("/marketplace")}
                title={t("sb.shop")}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-[#D4AF37]/15 dark:bg-[#D4AF37]/20 border border-[#D4AF37]/45 text-[#8A6D1B] dark:text-[#FACC15] font-mono font-bold text-xs sm:text-sm shadow-xs hover:scale-105 active:scale-95 transition-transform cursor-pointer"
              >
                <FontAwesomeIcon icon={faCoins} className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C59B27] dark:text-[#FACC15] shrink-0" />
                <span>{coinsCount}</span>
              </button>

              {/* Streak Pill */}
              <div className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-[#0057E7] dark:text-blue-400 font-mono font-bold text-xs">
                <Flame className="w-3.5 h-3.5 text-amber-500 animate-pulse shrink-0" />
                <span>{streakDays} kun</span>
              </div>

              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                title={canUseDark ? t("sb.theme") : t("sb.theme_locked")}
                className="p-1.5 sm:p-2 rounded-xl border border-[#E2E8F5] dark:border-[#1E2B54] bg-[#F2F6FF] dark:bg-[#0B1228] hover:bg-[#E2E8F5] dark:hover:bg-[#1E2B54] text-[#0B1F52] dark:text-blue-300 transition-colors cursor-pointer"
              >
                {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-800" />}
              </button>

              {/* Profile Avatar (Desktop only; hidden on mobile navbar) */}
              <button
                onClick={() => navigate("/profile")}
                className="hidden lg:flex relative w-8 h-8 sm:w-9 sm:h-9 rounded-full ring-2 ring-[#0088FF]/50 hover:ring-[#0088FF] overflow-hidden transition-all items-center justify-center bg-gradient-to-br from-[#0057E7] to-[#0088FF] cursor-pointer shrink-0"
              >
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4 text-white" />
                )}
                {(unreadCount || 0) > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 bg-red-500 text-white rounded-full text-[9px] font-mono font-bold flex items-center justify-center border-2 border-white dark:border-[#080D1F]">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Jonlar (Hearts) ma'lumot va to'ldirish modali */}
      {heartsModalOpen && (
        <div
          className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setHeartsModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#0E1733] rounded-t-3xl sm:rounded-3xl border border-[#E2E8F5] dark:border-[#1E2B54] w-full max-w-sm p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0088FF]/15 flex items-center justify-center">
                  <Heart className="w-5 h-5 text-[#0088FF] fill-[#0088FF]" />
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-[#0B1F52] dark:text-[#F0F6FF] text-base leading-tight">
                    Jonlar
                  </h3>
                  <p className="text-[11px] text-[#4E6185] dark:text-[#7DD3FC]/75 font-medium">
                    Test ishlash uchun kerak
                  </p>
                </div>
              </div>
              <button
                onClick={() => setHeartsModalOpen(false)}
                className="p-1 rounded-lg text-[#4E6185] hover:bg-[#F2F6FF] dark:hover:bg-[#1E2B54] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 5 ta yashil yurakchalar */}
            <div className="flex items-center justify-center gap-2.5 py-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-8 h-8 transition-all duration-300 ${
                    i < heartsCount
                      ? "text-[#0088FF] fill-[#0088FF] drop-shadow-[0_2px_8px_rgba(0,136,255,0.35)] scale-105"
                      : "text-zinc-200 dark:text-zinc-700 fill-zinc-200 dark:fill-zinc-700"
                  }`}
                />
              ))}
            </div>

            <div className="space-y-1.5 text-center bg-[#F2F8F4] dark:bg-[#0B1228] p-3 rounded-2xl border border-[#0088FF]/20">
              <p className="font-mono font-bold text-base text-[#0057E7] dark:text-[#7DD3FC]">
                {isPro ? "Cheksiz jonlar (Pro)" : `${heartsCount} / 5 jon mavjud`}
              </p>
              <p className="text-xs text-[#33466B] dark:text-[#93C5FD]/85 font-medium leading-relaxed">
                Testda xato qilganda 1 ta jon kamayadi. Har 30 daqiqada 1 ta jon o'z-o'zidan tiklanadi.
              </p>
            </div>

            {/* To'ldirish amali */}
            {heartsCount < 5 ? (
              <div className="pt-1">
                <button
                  onClick={() => {
                    setHeartsModalOpen(false);
                    if (isPro) {
                      handleProRefill();
                    } else {
                      setCoinDialogOpen(true);
                    }
                  }}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#0057E7] to-[#0088FF] hover:from-[#0088FF] hover:to-[#0057E7] text-white font-bold text-xs uppercase flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(0,136,255,0.25)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Zap className="w-4 h-4 fill-white" />
                  <span>{isPro ? "Bepul to'ldirish (Pro)" : "1 coin evaziga to'ldirish"}</span>
                </button>
              </div>
            ) : (
              <div className="text-center py-1">
                <span className="text-xs font-bold text-[#0057E7] dark:text-[#0088FF]">
                  Jonlaringiz to'liq! Barcha testlarni bemalol ishlashingiz mumkin.
                </span>
              </div>
            )}

            {!isPro && (
              <button
                onClick={() => {
                  setHeartsModalOpen(false);
                  navigate("/pro");
                }}
                className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-[#0057E7] dark:text-blue-300 hover:text-[#0088FF] py-1 transition-colors cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>Pro obuna bilan cheksiz jonlar</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Coin orqali to'ldirish dialogi */}
      <CoinPurchaseDialog
        open={coinDialogOpen}
        onClose={() => setCoinDialogOpen(false)}
        title="Jonlarni to'ldirish"
        description={<>5/5 jonni to'liq to'ldirib olasiz. Pro foydalanuvchilar uchun <b>bepul</b>.</>}
        cost={1}
        currentCoins={coinsCount}
        onConfirm={handleRefill}
        confirmLabel="1 coin bilan"
        successTitle="Jonlar to'ldirildi!"
      />
    </>
  );
};

export default StatusBar;
