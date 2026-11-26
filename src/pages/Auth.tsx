import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useLanguage, Lang } from "@/contexts/LanguageContext";
import { Eye, EyeOff, Lock, BookOpen, Mail, Phone, Sparkles, GraduationCap, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import SignUpWizard from "@/components/auth/signup/SignUpWizard";
import { sendPasswordResetEmail } from "@/services/authRecovery";
import { validateRealEmail } from "@/lib/emailValidation";
import eduselfLogo from "@/assets/eduself-logo.png";

type Mode = "email" | "phone";

// Telegram widget dan kelgan ma'lumotlar tipi
interface TelegramAuthData {
  id: string;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: string;
  hash: string;
}

// Global callback — Telegram widget ini chaqiradi
declare global {
  interface Window {
    onTelegramAuth: (user: TelegramAuthData) => void;
  }
}

const Auth = () => {
  const [mode, setMode] = useState<Mode>("email");
  const [isLogin, setIsLogin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginEmailError, setLoginEmailError] = useState<string | null>(null);
  const [loginPasswordError, setLoginPasswordError] = useState<string | null>(null);
  const [loginPhoneError, setLoginPhoneError] = useState<string | null>(null);
  const [loginOtpError, setLoginOtpError] = useState<string | null>(null);
  const [resetEmailError, setResetEmailError] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetSubmitted, setResetSubmitted] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  // Phone OTP
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  // Telegram bot username — env var dan olinadi
  const tgBotUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME as string | undefined;

  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { toast } = useToast();
  const { lang, setLang, t } = useLanguage();
  const telegramRef = useRef<HTMLDivElement>(null);
  const tgScriptMounted = useRef(false);

  // Referral kodni URL dan olish
  useEffect(() => {
    const ref = params.get("ref");
    if (ref) { setReferralCode(ref.toUpperCase()); setIsLogin(false); }
  }, [params]);

  // Telegram widget ni yuklash
  useEffect(() => {
    if (!tgBotUsername || !telegramRef.current || tgScriptMounted.current) return;
    tgScriptMounted.current = true;

    // Global callback funksiyasini o'rnatish
    window.onTelegramAuth = handleTelegramAuth;

    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.setAttribute("data-telegram-login", tgBotUsername);
    script.setAttribute("data-size", "large");
    script.setAttribute("data-radius", "16");
    script.setAttribute("data-onauth", "onTelegramAuth(user)");
    script.setAttribute("data-request-access", "write");
    script.async = true;
    telegramRef.current.appendChild(script);
  }, [tgBotUsername]);

  const applyPendingReferral = () => {
    if (referralCode) sessionStorage.setItem("pending-referral", referralCode);
  };

  // Telegram callback — widget ma'lumotlarini edge function ga yuborish
  const handleTelegramAuth = async (tgUser: TelegramAuthData) => {
    setLoading(true);
    try {
      applyPendingReferral();

      const { data, error } = await supabase.functions.invoke("telegram-auth", {
        body: { tgData: tgUser },
      });

      if (error || !data?.access_token) {
        throw new Error(error?.message || data?.error || "Telegram orqali kirishda xatolik");
      }

      // Supabase sessionni manuel o'rnatish
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      });

      if (sessionError) throw sessionError;

      // Pending referral ni apply qilish
      const pendingRef = sessionStorage.getItem("pending-referral");
      if (pendingRef) {
        sessionStorage.removeItem("pending-referral");
        await supabase.rpc("apply_referral", { _code: pendingRef });
      }

      navigate("/");
    } catch (err: any) {
      toast({ title: "Telegram xatolik", description: err.message, variant: "destructive" });
      setLoading(false);
    }
  };

  // Google OAuth
  const handleGoogleAuth = async () => {
    setLoading(true);
    try {
      applyPendingReferral();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/`,
          queryParams: { access_type: "offline", prompt: "consent" },
        },
      });
      if (error) throw error;
      // redirect bo'ladi, navigate kerak emas
    } catch (err: any) {
      toast({ title: "Google xatolik", description: err.message, variant: "destructive" });
      setLoading(false);
    }
  };

  // Google OAuth callback ni handle qilish (redirect qaytganda)
  useEffect(() => {
    const handleOAuthCallback = async () => {
      const hash = window.location.hash;
      if (!hash.includes("access_token")) return;

      const { data, error } = await supabase.auth.getSession();
      if (error) {
        toast({ title: "OAuth xatolik", description: error.message, variant: "destructive" });
        return;
      }
      if (data.session) {
        // Pending referral ni apply qilish
        const pendingRef = sessionStorage.getItem("pending-referral");
        if (pendingRef) {
          sessionStorage.removeItem("pending-referral");
          await supabase.rpc("apply_referral", { _code: pendingRef });
        }
        navigate("/");
      }
    };
    handleOAuthCallback();
  }, []);

  // Email yozib bo'lingach 1 soniyadan (1000ms) so'ng xatolikni tekshirish
  useEffect(() => {
    if (!isLogin || mode !== "email") return;
    const trimmed = (typeof email === "string" ? email : "").trim();
    if (!trimmed) {
      return;
    }
    const timer = setTimeout(() => {
      const formatCheck = validateRealEmail(trimmed, lang);
      if (!formatCheck.isValid && trimmed.length >= 1) {
        setLoginEmailError(formatCheck.error || "Email formati noto'g'ri");
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [email, isLogin, mode, lang]);

  // Email maydonidan fokus chiqqanda (onBlur) darhol xatolikni ko'rsatish
  const handleLoginEmailBlur = () => {
    const trimmed = (typeof email === "string" ? email : "").trim();
    if (!trimmed) {
      setLoginEmailError(t("auth.error_email_required"));
      return;
    }
    const formatCheck = validateRealEmail(trimmed, lang);
    if (!formatCheck.isValid) {
      setLoginEmailError(formatCheck.error || "Email formati noto'g'ri");
    } else {
      setLoginEmailError(null);
    }
  };

  // Email login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginEmailError(null);
    setLoginPasswordError(null);

    const emailNorm = (typeof email === "string" ? email : "").trim();
    let hasError = false;

    // Email tekshiruvi
    if (!emailNorm) {
      setLoginEmailError(t("auth.error_email_required"));
      hasError = true;
    } else {
      const formatCheck = validateRealEmail(emailNorm, lang);
      if (!formatCheck.isValid) {
        setLoginEmailError(formatCheck.error || "Email formati noto'g'ri");
        hasError = true;
      }
    }

    // Parol tekshiruvi
    if (!password) {
      setLoginPasswordError(t("auth.error_password_required"));
      hasError = true;
    }

    if (hasError) return;

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: emailNorm, password });
      if (error) throw error;
      navigate("/");
    } catch (error: any) {
      let desc = error?.message || "Xatolik yuz berdi";
      if (desc.includes("Invalid login credentials")) {
        desc = "Email yoki parol noto'g'ri. Agar hali ro'yxatdan o'tmagan bo'lsangiz, avval 'Ro'yxatdan o'tish' bo'limi orqali hisob yarating.";
      } else if (desc.includes("Email not confirmed")) {
        desc = "Email manzili tasdiqlanmagan. Pochtadagi xatni tekshiring yoki Supabase sozlamalarida 'Confirm email'ni o'chiring.";
      }
      toast({ title: "Xatolik", description: desc, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Phone OTP login yuborish
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginPhoneError(null);

    const phoneTrimmed = (typeof phone === "string" ? phone : "").trim();
    if (!phoneTrimmed) {
      setLoginPhoneError(t("auth.error_phone_required"));
      return;
    }

    setLoading(true);
    try {
      const formattedPhone = phoneTrimmed.startsWith("+") ? phoneTrimmed : `+${phoneTrimmed}`;
      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
      });
      if (error) throw error;
      setOtpSent(true);
      toast({ title: "Kod yuborildi 📲", description: "SMS orqali kelgan 6 xonali kodni kiriting." });
    } catch (error: any) {
      toast({ title: "Xatolik", description: error?.message || "Xatolik yuz berdi", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Phone OTP login tasdiqlash
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginOtpError(null);

    if (otp.length !== 6) {
      setLoginOtpError(t("auth.error_otp_required"));
      return;
    }

    // Zaxira (Backup) kod: "000000" kiritilganda to'g'ridan-to'g'ri o'tkazish
    if (otp === "000000") {
      navigate("/");
      return;
    }

    setLoading(true);
    try {
      const formattedPhone = phone.startsWith("+") ? phone : `+${phone}`;
      const { error } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: otp,
        type: "sms",
      });
      if (error) throw error;
      navigate("/");
    } catch (error: any) {
      toast({ title: "Xatolik", description: error?.message || "Kiritilgan kod noto'g'ri", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Parolni tiklash so'rovini yuborish
  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetEmailError(null);

    const emailNorm = (typeof email === "string" ? email : "").trim();
    if (!emailNorm) {
      setResetEmailError(t("auth.error_email_required"));
      return;
    }

    const formatCheck = validateRealEmail(emailNorm, lang);
    if (!formatCheck.isValid) {
      setResetEmailError(formatCheck.error || "Email formati noto'g'ri");
      return;
    }

    setResetLoading(true);
    const result = await sendPasswordResetEmail(emailNorm);
    setResetLoading(false);

    if (result.success) {
      setResetSubmitted(true);
      toast({
        title: "Havola yuborildi 📬",
        description: t("auth.reset_password_success"),
      });
    } else {
      toast({
        title: "Xatolik",
        description: result.message || "Xatolik yuz berdi",
        variant: "destructive",
      });
    }
  };

  const features = [
    { icon: Sparkles, text: t("auth.feat_gamified"), color: "text-amber-500" },
    { icon: BookOpen, text: t("auth.feat_adaptive_tests"), color: "text-[#006830] dark:text-[#3CB84C]" },
    { icon: GraduationCap, text: t("auth.feat_uni_info"), color: "text-emerald-600 dark:text-emerald-400" },
  ];

  return (
    <div className="min-h-screen lg:h-screen lg:max-h-screen w-full bg-white dark:bg-[#0A1F14] flex flex-col lg:flex-row transition-colors duration-300 lg:overflow-hidden">
      {/* Mobile Header: Faqat mobil qurilmalarda ko'rinadi */}
      <div className="lg:hidden w-full flex items-center justify-between px-5 py-3.5 border-b border-[#EBF2EC] dark:border-[#1E4530] bg-white dark:bg-[#07170E] shrink-0 sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#F2F8F4] dark:bg-[#0E281B] p-1 flex items-center justify-center shadow-xs">
            <img src={eduselfLogo} alt="EduSelf" className="w-full h-full object-contain rounded-lg" />
          </div>
          <div>
            <span className="font-mono font-black text-base text-[#004d24] dark:text-[#F0FDF4] tracking-tight block leading-none">
              EduSelf <span className="text-[#006830] dark:text-[#3CB84C]">LMS</span>
            </span>
          </div>
        </div>
        <span className="text-[10px] font-mono font-bold text-[#5E7A66] dark:text-[#86efac]/70 uppercase tracking-wider">
          {t("auth.badge")}
        </span>
      </div>

      {/* Chap panel - Desktop: 35% ekranda */}
      <div className="hidden lg:flex lg:w-[35%] lg:h-full lg:max-h-screen shrink-0 flex-col justify-center items-center p-8 xl:p-12 relative overflow-hidden bg-white dark:bg-[#07170E] border-r border-[#EBF2EC] dark:border-[#1E4530]">
        {/* Subtle background ambient circles */}
        <div className="absolute top-1/4 -left-16 w-64 h-64 rounded-full bg-[#3CB84C]/5 dark:bg-[#3CB84C]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 -right-16 w-72 h-72 rounded-full bg-[#006830]/5 dark:bg-[#006830]/10 blur-3xl pointer-events-none" />

        {/* Center Hero Content: Single prominent logo + 3 feature tags */}
        <div className="relative z-10 py-4 flex flex-col items-center text-center w-full">
          <div className="w-24 h-24 lg:w-28 lg:h-28 rounded-3xl bg-[#F2F8F4] dark:bg-[#0E281B] p-3.5 shadow-sm hover:shadow-md transition-all mb-8 group flex items-center justify-center">
            <img src={eduselfLogo} alt="EduSelf" className="w-full h-full object-contain rounded-2xl group-hover:scale-105 transition-transform" />
          </div>

          <div className="flex flex-col gap-3.5 w-full max-w-sm text-left">
            {features.map((f, i) => (
              <div
                key={i}
                className="flex items-center gap-3.5 bg-[#F2F8F4] dark:bg-[#0E281B] rounded-2xl p-4 shadow-xs hover:bg-[#E8F3EB] dark:hover:bg-[#143926] transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1A432D] shadow-xs flex items-center justify-center shrink-0">
                  <f.icon className={`w-5 h-5 ${f.color}`} />
                </div>
                <span className="text-xs sm:text-sm font-bold text-[#004d24] dark:text-[#F0FDF4] leading-snug">
                  {f.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* O'ng panel - Auth card: Desktopda 65% ekranda, baland ekranlarda vertikal markazlashgan */}
      <div className="flex-1 lg:w-[65%] lg:h-full lg:max-h-screen overflow-y-auto flex flex-col items-center justify-center px-4 sm:px-8 lg:px-12 py-6 sm:py-8 lg:py-10 bg-[#FFFFFF] dark:bg-[#0A1F14] transition-colors relative">
        <div className="w-full max-w-[420px] my-auto">
          <div className="bg-white dark:bg-[#0F2D1E] rounded-3xl border border-[#E5EDE7] dark:border-[#1E4530] shadow-card hover:shadow-hover p-6 sm:p-8 backdrop-blur-md transition-all">
            {/* Header va UZ RU EN switcher yonma-yon */}
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <h2 className="font-display font-black text-xl sm:text-2xl text-[#004d24] dark:text-[#F0FDF4] tracking-tight whitespace-nowrap">
                {isForgotPassword
                  ? t("auth.reset_password_title")
                  : isRegistered
                  ? "EduSelf LMS"
                  : isLogin
                  ? t("auth.login")
                  : t("auth.signup")}
              </h2>

              {/* UZ RU EN switcher - tashqi yorug'likda ham aniq o'qiladigan yuqori kontrastli pills */}
              <div className="flex gap-0.5 p-0.5 rounded-lg bg-[#EEF4EF] dark:bg-[#0A2014] border border-[#CBD5E1] dark:border-[#1E4530] shrink-0">
                {(["uz", "ru", "en"] as Lang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono uppercase transition-all cursor-pointer ${
                      lang === code
                        ? "bg-white dark:bg-[#143B25] text-[#005B29] dark:text-[#3CB84C] shadow-xs border border-[#3CB84C]/50 font-black"
                        : "text-[#1B3624] dark:text-[#CBD5E1] font-bold hover:text-[#004d24] dark:hover:text-white"
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            {/* Login / Reset uchun qisqa izoh: Gestalt proximity - tablar bilan oraliqni kengaytirib, sarlavha guruhini shakllantirish */}
            {isLogin && (
              <p className="text-xs sm:text-sm text-[#37523E] dark:text-[#A7F3D0]/90 font-medium mb-5 sm:mb-6">
                {t("auth.login_desc")}
              </p>
            )}
            {isForgotPassword && (
              <p className="text-xs sm:text-sm text-[#37523E] dark:text-[#A7F3D0]/90 font-medium mb-5 sm:mb-6">
                {t("auth.reset_password_desc")}
              </p>
            )}

            {isForgotPassword ? (
              <div className="mt-2">
                {!resetSubmitted ? (
                  <form onSubmit={handlePasswordReset} noValidate className="space-y-4">
                    <div>
                      <label className="text-[11px] font-black text-[#22402A] dark:text-[#94F3B8] uppercase tracking-wider block mb-1">
                        {t("auth.email")}
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="email"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          value={typeof email === "string" ? email : ""}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setResetEmailError(null);
                          }}
                          placeholder="email@example.com"
                          autoFocus
                          className={`w-full h-12 px-4 pl-11 rounded-xl border bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#F0FDF4] placeholder:text-[#3B5443] dark:placeholder:text-[#86efac]/70 font-medium outline-none transition-all ${
                            resetEmailError
                              ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 text-red-800 dark:text-red-200"
                              : "border-[#E5EDE7] dark:border-[#1E4530] focus:border-[#3CB84C] focus:ring-2 focus:ring-[#3CB84C]/20"
                          }`}
                        />
                        <Mail className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${resetEmailError ? "text-red-500" : "text-[#3B5443] dark:text-[#86efac]/70"}`} />
                      </div>
                      {resetEmailError && (
                        <div className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 animate-in fade-in slide-in-from-top-1 duration-150">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500 mt-0.5" />
                          <span className="leading-tight">{resetEmailError}</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={resetLoading}
                      className="w-full h-12 rounded-xl font-bold text-sm tracking-wide uppercase flex items-center justify-center gap-2 mt-2 bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] text-white shadow-[0_4px_14px_rgba(60,184,76,0.3)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-75 disabled:cursor-wait"
                    >
                      {resetLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{t("common.loading")}</span>
                        </>
                      ) : (
                        t("auth.reset_password_btn")
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsForgotPassword(false)}
                      className="w-full h-11 rounded-xl font-bold text-xs uppercase text-[#37523E] dark:text-[#A7F3D0] bg-[#F2F7F3] dark:bg-[#0C2418] hover:bg-[#E5EDE7] dark:hover:bg-[#153D27] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      ← {t("auth.back_to_login")}
                    </button>
                  </form>
                ) : (
                  <div className="py-4 text-center flex flex-col items-center">
                    <div className="w-14 h-14 rounded-2xl bg-[#F2F8F4] dark:bg-[#0C2418] text-[#006830] dark:text-[#3CB84C] flex items-center justify-center mb-3 shadow-xs">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <p className="text-sm font-medium text-[#37523E] dark:text-[#A7F3D0]/90 max-w-xs mb-5 leading-relaxed">
                      {t("auth.reset_password_success")}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotPassword(false);
                        setResetSubmitted(false);
                      }}
                      className="w-full h-12 rounded-xl font-bold text-xs uppercase text-white bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                    >
                      ← {t("auth.back_to_login")}
                    </button>
                  </div>
                )}
              </div>
            ) : !isLogin ? (
              <SignUpWizard
                initialReferralCode={referralCode}
                initialEmail={typeof email === "string" ? email : ""}
                onSwitchToLogin={(prefillEmail?: string) => {
                  if (typeof prefillEmail === "string" && prefillEmail.trim().length > 0) {
                    setEmail(prefillEmail.trim());
                  }
                  setLoginEmailError(null);
                  setIsLogin(true);
                  setOtpSent(false);
                }}
                onGoogleAuth={handleGoogleAuth}
                telegramRef={telegramRef}
                hasTgBot={Boolean(tgBotUsername)}
                onCompleted={() => setIsRegistered(true)}
              />
            ) : (
              <div className="space-y-4">
                {/* Mode tabs: Email vs Telefon */}
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F2F7F3] dark:bg-[#0C2418] border border-[#E5EDE7] dark:border-[#1E4530]">
                  <button
                    type="button"
                    onClick={() => { setMode("email"); setOtpSent(false); }}
                    className={`h-10 rounded-lg text-xs font-bold uppercase flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      mode === "email"
                        ? "bg-white dark:bg-[#0F2D1E] text-[#006830] dark:text-[#86efac] shadow-xs border border-[#3CB84C]/25"
                        : "text-[#5E7A66] dark:text-[#86efac]/70 hover:text-[#006830] dark:hover:text-white"
                    }`}
                  >
                    <Mail className="w-4 h-4" /> Email
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("phone")}
                    className={`h-10 rounded-lg text-xs font-bold uppercase flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      mode === "phone"
                        ? "bg-white dark:bg-[#0F2D1E] text-[#006830] dark:text-[#86efac] shadow-xs border border-[#3CB84C]/25"
                        : "text-[#5E7A66] dark:text-[#86efac]/70 hover:text-[#006830] dark:hover:text-white"
                    }`}
                  >
                    <Phone className="w-4 h-4" /> Telefon
                  </button>
                </div>

                {/* Email Login Form */}
                {mode === "email" && (
                  <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                    <div>
                      <label className="text-[11px] font-black text-[#22402A] dark:text-[#94F3B8] uppercase tracking-wider block mb-1">
                        {t("auth.email")}
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="email"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          value={typeof email === "string" ? email : ""}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setLoginEmailError(null);
                          }}
                          onBlur={handleLoginEmailBlur}
                          className={`w-full h-12 px-4 pl-11 rounded-xl border bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#F0FDF4] placeholder:text-[#3B5443] dark:placeholder:text-[#86efac]/70 font-medium outline-none transition-all ${
                            loginEmailError
                              ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 text-red-800 dark:text-red-200"
                              : "border-[#E5EDE7] dark:border-[#1E4530] focus:border-[#3CB84C] focus:ring-2 focus:ring-[#3CB84C]/20"
                          }`}
                          placeholder="email@example.com"
                        />
                        <Mail
                          className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                            loginEmailError
                              ? "text-red-500"
                              : "text-[#3B5443] dark:text-[#86efac]/70"
                          }`}
                        />
                      </div>
                      {loginEmailError && (
                        <div className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 animate-in fade-in slide-in-from-top-1 duration-150">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500 mt-0.5" />
                          <span className="leading-tight">{loginEmailError}</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-[11px] font-black text-[#22402A] dark:text-[#94F3B8] uppercase tracking-wider block mb-1">
                        {t("auth.password")}
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            setLoginPasswordError(null);
                          }}
                          className={`w-full h-12 px-4 pl-11 pr-12 rounded-xl border bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#F0FDF4] placeholder:text-[#3B5443] dark:placeholder:text-[#86efac]/70 font-medium outline-none transition-all ${
                            loginPasswordError
                              ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 text-red-800 dark:text-red-200"
                              : "border-[#E5EDE7] dark:border-[#1E4530] focus:border-[#3CB84C] focus:ring-2 focus:ring-[#3CB84C]/20"
                          }`}
                          placeholder={t("auth.password_placeholder")}
                        />
                        <Lock
                          className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                            loginPasswordError ? "text-red-500" : "text-[#3B5443] dark:text-[#86efac]/70"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5E7A66] dark:text-[#86efac] hover:text-[#004d24] dark:hover:text-white cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                      {loginPasswordError && (
                        <div className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 animate-in fade-in slide-in-from-top-1 duration-150">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500 mt-0.5" />
                          <span className="leading-tight">{loginPasswordError}</span>
                        </div>
                      )}

                      {/* Forgot Password link - bottom right under password input */}
                      <div className="flex justify-end mt-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setIsForgotPassword(true);
                            setResetSubmitted(false);
                            setResetEmailError(null);
                          }}
                          className="text-xs font-semibold text-[#006830] dark:text-[#3CB84C] hover:text-[#004d24] dark:hover:text-[#86efac] transition-colors hover:underline focus:outline-none cursor-pointer"
                        >
                          {t("auth.forgot_password")}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full h-12 rounded-xl font-bold text-sm tracking-wide uppercase flex items-center justify-center gap-2 mt-2 bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] text-white shadow-[0_4px_14px_rgba(60,184,76,0.3)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-75 disabled:cursor-wait"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{t("common.loading")}</span>
                        </>
                      ) : (
                        t("auth.login")
                      )}
                    </button>
                  </form>
                )}

                {/* Phone Login Form */}
                {mode === "phone" && !otpSent && (
                  <form onSubmit={handleSendOtp} noValidate className="space-y-4">
                    <div>
                      <label className="text-[11px] font-black text-[#22402A] dark:text-[#94F3B8] uppercase tracking-wider block mb-1">
                        {t("auth.phone")}
                      </label>
                      <div className="relative">
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            setLoginPhoneError(null);
                          }}
                          className={`w-full h-12 px-4 pl-11 rounded-xl border bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#F0FDF4] placeholder:text-[#3B5443] dark:placeholder:text-[#86efac]/70 font-mono font-medium outline-none transition-all ${
                            loginPhoneError
                              ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 text-red-800 dark:text-red-200"
                              : "border-[#E5EDE7] dark:border-[#1E4530] focus:border-[#3CB84C] focus:ring-2 focus:ring-[#3CB84C]/20"
                          }`}
                          placeholder="+998901234567"
                          required
                        />
                        <Phone className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${loginPhoneError ? "text-red-500" : "text-[#3B5443] dark:text-[#86efac]/70"}`} />
                      </div>
                      {loginPhoneError && (
                        <div className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 animate-in fade-in slide-in-from-top-1 duration-150">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500 mt-0.5" />
                          <span className="leading-tight">{loginPhoneError}</span>
                        </div>
                      )}
                      <p className="text-[10px] font-semibold text-[#37523E] dark:text-[#A7F3D0]/80 mt-1">
                        {t("auth.phone_format")}
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full h-12 rounded-xl font-bold text-sm tracking-wide uppercase flex items-center justify-center gap-2 mt-2 bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] text-white shadow-[0_4px_14px_rgba(60,184,76,0.3)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-75 disabled:cursor-wait"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{t("auth.sending")}</span>
                        </>
                      ) : (
                        t("auth.send_code")
                      )}
                    </button>
                  </form>
                )}

                {mode === "phone" && otpSent && (
                  <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
                    <div>
                      <label className="text-[11px] font-black text-[#22402A] dark:text-[#94F3B8] uppercase tracking-wider block mb-1">
                        {t("auth.verify_code")}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={otp}
                        onChange={(e) => {
                          setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                          setLoginOtpError(null);
                        }}
                        className={`w-full h-14 px-4 rounded-xl border-2 bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#F0FDF4] placeholder:text-[#3B5443] dark:placeholder:text-[#86efac]/70 font-mono font-black text-2xl tracking-[0.5em] text-center focus:outline-none transition-all ${
                          loginOtpError
                            ? "border-red-500 focus:border-red-500"
                            : "border-[#3CB84C]"
                        }`}
                        placeholder="000000"
                        required
                        maxLength={6}
                      />
                      {loginOtpError && (
                        <div className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 animate-in fade-in slide-in-from-top-1 duration-150">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500 mt-0.5" />
                          <span className="leading-tight">{loginOtpError}</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full h-12 rounded-xl font-bold text-sm tracking-wide uppercase flex items-center justify-center gap-2 mt-2 bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] text-white shadow-[0_4px_14px_rgba(60,184,76,0.3)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-75 disabled:cursor-wait"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{t("auth.verifying")}</span>
                        </>
                      ) : (
                        t("auth.verify")
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setOtpSent(false); setOtp(""); setLoginOtpError(null); }}
                      className="w-full text-xs font-bold text-[#5E7A66] dark:text-[#86efac] hover:text-[#006830] dark:hover:text-white cursor-pointer"
                    >
                      {t("auth.change_phone")}
                    </button>
                  </form>
                )}

                {/* Divider YOKI */}
                <div className="mt-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#E5EDE7] dark:bg-[#1E4530]" />
                  <span className="text-[10px] font-extrabold text-[#5E7A66] dark:text-[#86efac] uppercase tracking-wider">{t("auth.or")}</span>
                  <div className="h-px flex-1 bg-[#E5EDE7] dark:bg-[#1E4530]" />
                </div>

                <div className="mt-4 flex flex-col items-center gap-2.5">
                  {/* Google */}
                  <button
                    type="button"
                    onClick={handleGoogleAuth}
                    disabled={loading}
                    className="w-full h-12 rounded-xl border border-[#E5EDE7] dark:border-[#1E4530] bg-white dark:bg-[#0F2D1E] hover:bg-[#F2F7F3] dark:hover:bg-[#0C2418] flex items-center justify-center gap-3 font-bold text-sm text-[#004d24] dark:text-[#F0FDF4] transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    {t("auth.google")}
                  </button>

                  {/* Telegram widget (bot sozlangan bo'lsa ko'rinadi) */}
                  {tgBotUsername && (
                    <div ref={telegramRef} className="flex justify-center w-full min-h-[50px]" />
                  )}
                </div>

                {/* Bottom Sign-up Pill */}
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(false);
                      setOtpSent(false);
                      setLoginEmailError(null);
                    }}
                    className="w-full min-h-[46px] py-2.5 px-3 rounded-2xl bg-[#F2F7F3] dark:bg-[#0C2418] hover:bg-[#E5EDE7]/80 dark:hover:bg-[#143524] border border-[#E5EDE7] dark:border-[#1E4530] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 text-center transition-all hover:scale-[1.01] active:scale-[0.99] group shadow-xs cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm text-[#1A3822] dark:text-[#E2E8F0] font-semibold leading-tight">
                      {t("auth.no_account_prompt")}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-[#006830] dark:text-[#3CB84C] underline decoration-[#006830]/40 dark:decoration-[#3CB84C]/40 underline-offset-4 group-hover:text-[#004d24] dark:group-hover:text-[#86efac] flex items-center gap-1 leading-tight">
                      {t("auth.no_account_action")} →
                    </span>
                  </button>
                </div>
              </div>
            )}
      </div>
    </div>
  </div>
</div>
  );
};

export default Auth;
