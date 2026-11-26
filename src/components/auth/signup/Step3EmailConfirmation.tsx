import { useState, useEffect } from "react";
import { Mail, CheckCircle2, ArrowRight, ExternalLink, RefreshCw, Loader2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";

interface Step3EmailConfirmationProps {
  email: string;
  onSwitchToLogin: (prefillEmail?: string) => void;
}

export const Step3EmailConfirmation = ({
  email,
  onSwitchToLogin,
}: Step3EmailConfirmationProps) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [resendCooldown, setResendCooldown] = useState(60);
  const [isResending, setIsResending] = useState(false);

  // 60 soniyali orqaga hisoblash taymeri
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Email domeniga qarab to'g'ridan-to'g'ri pochta provayderiga havola aniqlash
  const getProviderInfo = (userEmail: string) => {
    const domain = (userEmail || "").split("@")[1]?.toLowerCase() || "";
    if (domain === "gmail.com" || domain === "googlemail.com") {
      return { name: "Gmail", url: "https://mail.google.com" };
    }
    if (
      domain === "mail.ru" ||
      domain === "inbox.ru" ||
      domain === "bk.ru" ||
      domain === "list.ru"
    ) {
      return { name: "Mail.ru", url: "https://mail.ru" };
    }
    if (
      domain === "yandex.ru" ||
      domain === "yandex.uz" ||
      domain === "yandex.com" ||
      domain === "ya.ru"
    ) {
      return { name: "Yandex Mail", url: "https://mail.yandex.ru" };
    }
    if (
      domain === "outlook.com" ||
      domain === "hotmail.com" ||
      domain === "live.com"
    ) {
      return { name: "Outlook", url: "https://outlook.live.com" };
    }
    if (domain === "icloud.com") {
      return { name: "iCloud Mail", url: "https://www.icloud.com/mail" };
    }
    return null;
  };

  const provider = getProviderInfo(email);

  // Tasdiqlash xatini qayta yuborish
  const handleResend = async () => {
    if (resendCooldown > 0 || isResending) return;
    const emailNorm = (email || "").trim().toLowerCase();
    if (!emailNorm) return;

    setIsResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: emailNorm,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) throw error;

      toast({
        title: "Xat yuborildi 📬",
        description: t("auth.resend_success"),
      });
      setResendCooldown(60);
    } catch (err: any) {
      toast({
        title: "Xatolik",
        description: err?.message || "Xat yuborishda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="space-y-4 py-1">
      {/* Visual Header & Hero Icon */}
      <div className="text-center flex flex-col items-center">
        <div className="relative mb-3">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F2F8F4] to-[#E5EDE7] dark:from-[#0C2418] dark:to-[#143B25] border border-[#3CB84C]/30 flex items-center justify-center text-[#006830] dark:text-[#3CB84C] shadow-sm">
            <Mail className="w-8 h-8 text-[#006830] dark:text-[#3CB84C]" />
          </div>
          <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#006830] dark:bg-[#3CB84C] text-white flex items-center justify-center shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-white" />
          </div>
        </div>

        <h3 className="font-display font-black text-lg sm:text-xl text-[#004d24] dark:text-[#F0FDF4] tracking-tight">
          {t("auth.verify_email_title")}
        </h3>
        <p className="text-xs text-[#5E7A66] dark:text-[#86efac]/80 font-medium mt-1">
          {t("auth.verify_email_sent_to")}
        </p>

        {/* Email badge */}
        <div className="mt-2 px-3.5 py-1.5 rounded-xl bg-[#F2F7F3] dark:bg-[#0C2418] border border-[#3CB84C]/30 text-xs sm:text-sm font-mono font-bold text-[#006830] dark:text-[#86efac] max-w-full break-all shadow-2xs">
          {email}
        </div>
      </div>

      {/* Ko'rsatma kartasi */}
      <div className="p-3.5 rounded-2xl bg-[#F2F7F3] dark:bg-[#0C2418] border border-[#E5EDE7] dark:border-[#1E4530] space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#004d24] dark:text-[#F0FDF4]">
          <Sparkles className="w-4 h-4 text-[#3CB84C]" />
          <span>Keyingi qadamlar:</span>
        </div>
        <ul className="space-y-1.5 text-[#37523E] dark:text-[#A7F3D0]/90 pl-1">
          <li className="flex items-start gap-2">
            <span className="w-4 h-4 rounded-full bg-white dark:bg-[#143B25] text-[#006830] dark:text-[#3CB84C] font-mono font-bold text-[10px] inline-flex items-center justify-center shrink-0 border border-[#E5EDE7] dark:border-[#1E4530] mt-0.5">
              1
            </span>
            <span>Pochtani (shu jumladan <b>Spam</b> jildini) tekshiring.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="w-4 h-4 rounded-full bg-white dark:bg-[#143B25] text-[#006830] dark:text-[#3CB84C] font-mono font-bold text-[10px] inline-flex items-center justify-center shrink-0 border border-[#E5EDE7] dark:border-[#1E4530] mt-0.5">
              2
            </span>
            <span>Xatdagi <b>Confirm your mail</b> havolasini bosing.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="w-4 h-4 rounded-full bg-white dark:bg-[#143B25] text-[#006830] dark:text-[#3CB84C] font-mono font-bold text-[10px] inline-flex items-center justify-center shrink-0 border border-[#E5EDE7] dark:border-[#1E4530] mt-0.5">
              3
            </span>
            <span>Tasdiqlangach, quyidagi tugma orqali hisobingizga kiring.</span>
          </li>
        </ul>
      </div>

      {/* Asosiy harakat tugmalari */}
      <div className="space-y-2 pt-1">
        {/* Agar Gmail/Mail.ru bo'lsa, to'g'ridan-to'g'ri o'tish tugmasi */}
        {provider && (
          <a
            href={provider.url}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 rounded-xl font-bold text-xs uppercase tracking-wide flex items-center justify-center gap-2 bg-[#F2F7F3] dark:bg-[#0C2418] hover:bg-[#E5EDE7] dark:hover:bg-[#153D27] text-[#006830] dark:text-[#3CB84C] border border-[#3CB84C]/40 transition-all cursor-pointer shadow-xs"
          >
            <ExternalLink className="w-4 h-4" />
            <span>{provider.name}-ni ochish</span>
          </a>
        )}

        {/* Kirish sahifasiga o'tish tugmasi (asosiysi) */}
        <button
          type="button"
          onClick={() => onSwitchToLogin(email)}
          className="w-full h-12 rounded-xl font-bold text-sm tracking-wide uppercase flex items-center justify-center gap-2 bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] text-white shadow-[0_4px_14px_rgba(60,184,76,0.3)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
        >
          <span>{t("auth.login")}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Qayta xat yuborish */}
      <div className="pt-2 text-center">
        <button
          type="button"
          onClick={handleResend}
          disabled={resendCooldown > 0 || isResending}
          className="text-xs font-semibold text-[#5E7A66] dark:text-[#86efac]/70 hover:text-[#004d24] dark:hover:text-white transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 inline-flex items-center gap-1.5"
        >
          {isResending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>
            {resendCooldown > 0
              ? `${t("auth.resend_verification")} (${resendCooldown}s)`
              : t("auth.resend_verification")}
          </span>
        </button>
      </div>
    </div>
  );
};

export default Step3EmailConfirmation;
