import { useState } from "react";
import { User, Shuffle, ArrowRight, ArrowLeft, Loader2 } from "lucide-react";
import AvatarModal from "./AvatarModal";
import { AVATARS } from "@/lib/avatars";
import { useLanguage } from "@/contexts/LanguageContext";

interface Step3ProfileProps {
  displayName: string;
  setDisplayName: (val: string) => void;
  avatarUrl: string;
  setAvatarUrl: (val: string) => void;
  referralCode: string;
  setReferralCode: (val: string) => void;
  loading: boolean;
  onSubmit: () => void;
  onBack: () => void;
}

export const Step3Profile = ({
  displayName,
  setDisplayName,
  avatarUrl,
  setAvatarUrl,
  referralCode,
  setReferralCode,
  loading,
  onSubmit,
  onBack,
}: Step3ProfileProps) => {
  const { t } = useLanguage();
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showPromo, setShowPromo] = useState(() => Boolean(referralCode));
  const [validationError, setValidationError] = useState("");

  const handleRandomAvatar = () => {
    const freePool = AVATARS.filter((a) => !a.premium);
    const r = freePool[Math.floor(Math.random() * freePool.length)];
    if (r) {
      setAvatarUrl(r.url);
    }
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    if (!displayName.trim() || displayName.trim().length < 2) {
      setValidationError(t("auth.error_name_required") || "Iltimos, ismingizni kiriting (kamida 2 ta belgi).");
      return;
    }

    onSubmit();
  };

  return (
    <>
      <form onSubmit={handleContinue} noValidate className="space-y-4">
        {validationError && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-xs font-bold">
            {validationError}
          </div>
        )}

        {/* Avatar tanlash qismi */}
        <div>
          <label className="text-[11px] font-black text-[#22402A] dark:text-[#94F3B8] uppercase tracking-wider block mb-1">
            {t("auth.avatar")}
          </label>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F2F7F3] dark:bg-[#0C2418] border border-[#E5EDE7] dark:border-[#1E4530]">
            <div className="w-16 h-16 rounded-2xl border-2 border-[#3CB84C] overflow-hidden bg-white dark:bg-[#0F2D1E] shrink-0 shadow-xs flex items-center justify-center">
              <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
            </div>

            <div className="flex-1 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setShowAvatarModal(true)}
                className="h-9 px-3.5 rounded-xl border border-[#E5EDE7] dark:border-[#1E4530] bg-white dark:bg-[#0F2D1E] font-bold text-xs uppercase text-[#004d24] dark:text-[#F0FDF4] hover:border-[#3CB84C]/50 transition-colors flex items-center justify-center cursor-pointer shadow-xs"
              >
                {t("auth.choose_avatar")}
              </button>

              <button
                type="button"
                onClick={handleRandomAvatar}
                className="h-8 px-3 rounded-xl text-xs font-semibold text-[#006830] dark:text-[#3CB84C] hover:text-[#004d24] dark:hover:text-[#86efac] transition-colors flex items-center gap-1.5 cursor-pointer self-start"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Tasodifiy almashtirish</span>
              </button>
            </div>
          </div>
        </div>

        {/* Ism kiritish */}
        <div>
          <label className="text-[11px] font-black text-[#22402A] dark:text-[#94F3B8] uppercase tracking-wider block mb-1">
            {t("auth.name")}
          </label>
          <div className="relative">
            <input
              type="text"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                setValidationError("");
              }}
              placeholder={t("auth.name_placeholder")}
              autoFocus
              className="w-full h-12 px-4 pl-11 rounded-xl border border-[#E5EDE7] dark:border-[#1E4530] bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#F0FDF4] placeholder:text-[#3B5443] dark:placeholder:text-[#86efac]/70 font-medium focus:border-[#3CB84C] focus:ring-2 focus:ring-[#3CB84C]/20 outline-none transition-all"
            />
            <User className="w-4 h-4 text-[#3B5443] dark:text-[#86efac]/70 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Promokod bo'limi: kichik matnli havola ortiga yashiringan ("Promokodingiz bormi?") */}
        {!showPromo ? (
          <div className="pt-0.5">
            <button
              type="button"
              onClick={() => setShowPromo(true)}
              className="text-xs font-bold text-[#006830] dark:text-[#3CB84C] hover:text-[#004d24] dark:hover:text-[#86efac] underline decoration-[#006830]/30 dark:decoration-[#3CB84C]/30 underline-offset-4 transition-colors cursor-pointer inline-flex items-center gap-1.5 py-1"
            >
              <span>{t("auth.have_promocode_question")}</span>
            </button>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-[#F2F7F3] dark:bg-[#0C2418] border border-[#E5EDE7] dark:border-[#1E4530] space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-black text-[#22402A] dark:text-[#94F3B8] uppercase tracking-wider block">
                {t("auth.referral")}
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowPromo(false);
                  setReferralCode("");
                }}
                className="text-[10px] font-bold text-[#5E7A66] dark:text-[#86efac]/70 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer"
              >
                Bekor qilish
              </button>
            </div>
            <div className="relative">
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                placeholder="ABCD1234"
                maxLength={12}
                autoCapitalize="characters"
                spellCheck={false}
                className="w-full h-11 px-4 rounded-xl border border-[#E5EDE7] dark:border-[#1E4530] bg-white dark:bg-[#0F2D1E] text-[#004d24] dark:text-[#F0FDF4] font-mono font-bold uppercase placeholder:text-[#3B5443] dark:placeholder:text-[#86efac]/70 focus:border-[#3CB84C] focus:ring-2 focus:ring-[#3CB84C]/20 outline-none transition-all"
              />
            </div>
            {referralCode.trim() && (
              <p className="text-[11px] font-mono font-bold text-[#006830] dark:text-[#3CB84C]">
                Promokod kiritildi: +50 coin
              </p>
            )}
          </div>
        )}

        {/* Navigatsiya tugmalari: Orqaga va Ro'yxatdan o'tish (proportsional, ixcham va bir qatorli pill tugmalar) */}
        <div className="flex items-center gap-2 pt-2 w-full">
          <button
            type="button"
            onClick={onBack}
            disabled={loading}
            className="h-10 px-4 rounded-full font-bold text-xs uppercase text-[#37523E] dark:text-[#A7F3D0] bg-[#F2F7F3] dark:bg-[#0C2418] hover:bg-[#E5EDE7] dark:hover:bg-[#153D27] transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t("auth.back_step")}</span>
          </button>

          <button
            type="submit"
            disabled={loading}
            className="flex-1 h-10 px-3 sm:px-4 rounded-full font-bold text-xs uppercase tracking-tight flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] text-white shadow-[0_3px_12px_rgba(60,184,76,0.25)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-75 disabled:cursor-wait whitespace-nowrap min-w-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span className="truncate">{t("common.loading") || "Tayyorlanmoqda..."}</span>
              </>
            ) : (
              <>
                <span className="truncate">{t("auth.finish_signup") || "Ro'yxatdan o'tish"}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Alohida modal oynada avatar tanlash (formaning ostida emas, ustki modal sifatida ochiladi) */}
      <AvatarModal
        open={showAvatarModal}
        onOpenChange={setShowAvatarModal}
        currentAvatar={avatarUrl}
        onSelectAvatar={setAvatarUrl}
      />
    </>
  );
};

export default Step3Profile;
