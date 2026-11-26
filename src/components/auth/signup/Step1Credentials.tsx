import { useState, useEffect } from "react";
import { Mail, Phone, Eye, EyeOff, Lock, Check, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { validateRealEmail } from "@/lib/emailValidation";

interface Step1CredentialsProps {
  mode: "email" | "phone";
  setMode: (mode: "email" | "phone") => void;
  email: string;
  setEmail: (val: string) => void;
  password: string;
  setPassword: (val: string) => void;
  phone: string;
  setPhone: (val: string) => void;
  loading: boolean;
  alreadyRegisteredEmail?: string;
  onClearAlreadyRegistered?: () => void;
  onSendPhoneOtp: (e: React.FormEvent) => Promise<void>;
  onNextEmail: () => void;
  onGoogleAuth: () => void;
  telegramRef: React.RefObject<HTMLDivElement>;
  hasTgBot: boolean;
  onSwitchToLogin: (prefillEmail?: string) => void;
}

export const Step1Credentials = ({
  mode,
  setMode,
  email,
  setEmail,
  password,
  setPassword,
  phone,
  setPhone,
  loading,
  alreadyRegisteredEmail = "",
  onClearAlreadyRegistered,
  onSendPhoneOtp,
  onNextEmail,
  onGoogleAuth,
  telegramRef,
  hasTgBot,
  onSwitchToLogin,
}: Step1CredentialsProps) => {
  const { t, lang } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);

  // Email xatoliklari (to'g'ridan-to'g'ri maydon ostida ko'rsatiladi)
  const [emailError, setEmailError] = useState<string | null>(null);
  const emailAlreadyExists = Boolean(
    alreadyRegisteredEmail &&
      email.trim().toLowerCase() === alreadyRegisteredEmail.trim().toLowerCase()
  );

  // Parol va telefon xatoliklari
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Parol holati
  const isPasswordWritten = password.length > 0;
  const isPasswordValid = password.length >= 8;

  // Email yozib bo'lingach tekshiruv (debounced - 1 soniya)
  useEffect(() => {
    if (mode !== "email") return;
    const trimmed = email.trim();

    if (!trimmed) {
      setEmailError(null);
      return;
    }

    const timer = setTimeout(() => {
      const formatCheck = validateRealEmail(trimmed, lang);
      if (!formatCheck.isValid) {
        if (trimmed.length >= 1) {
          setEmailError(formatCheck.error || null);
        }
        return;
      }
      setEmailError(null);
    }, 1000);

    return () => clearTimeout(timer);
  }, [email, mode, lang]);

  // Maydondan fokus chiqqanda (onBlur) darhol xatolikni ko'rsatish
  const handleEmailBlur = () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError(t("auth.error_email_required"));
      return;
    }

    const formatCheck = validateRealEmail(trimmed, lang);
    if (!formatCheck.isValid) {
      setEmailError(formatCheck.error || null);
    } else {
      setEmailError(null);
    }
  };

  const handleEmailContinue = (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setPasswordError(null);

    const emailNorm = (typeof email === "string" ? email : "").trim();
    let hasError = false;

    // 1. Email maydonini tekshirish
    if (!emailNorm) {
      setEmailError(t("auth.error_email_required"));
      hasError = true;
    } else {
      const emailResult = validateRealEmail(emailNorm, lang);
      if (!emailResult.isValid) {
        setEmailError(emailResult.error || null);
        hasError = true;
      }
    }

    // 2. Parol maydonini tekshirish
    if (!password) {
      setPasswordError(t("auth.error_password_required"));
      hasError = true;
    } else if (password.length < 8) {
      setPasswordError(t("auth.error_password_length"));
      hasError = true;
    }

    if (hasError) return;

    if (emailAlreadyExists) {
      return;
    }

    onNextEmail();
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError(null);
    const phoneTrimmed = (typeof phone === "string" ? phone : "").trim();
    if (!phoneTrimmed) {
      setPhoneError(t("auth.error_phone_required"));
      return;
    }
    await onSendPhoneOtp(e);
  };

  const hasEmailError = Boolean(emailError || emailAlreadyExists);

  return (
    <div className="space-y-4">
      {/* Mode switcher tabs: Email vs Telefon */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F2F7F3] dark:bg-[#0C2418] border border-[#E5EDE7] dark:border-[#1E4530]">
        <button
          type="button"
          onClick={() => {
            setMode("email");
            setEmailError(null);
          }}
          className={`h-10 rounded-lg text-xs font-bold uppercase flex items-center justify-center gap-2 transition-all cursor-pointer ${
            mode === "email"
              ? "bg-white dark:bg-[#0F2D1E] text-[#006830] dark:text-[#86efac] shadow-xs border border-[#3CB84C]/25"
              : "text-[#5E7A66] dark:text-[#86efac]/70 hover:text-[#004d24] dark:hover:text-white"
          }`}
        >
          <Mail className="w-4 h-4" /> Email
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("phone");
            setEmailError(null);
          }}
          className={`h-10 rounded-lg text-xs font-bold uppercase flex items-center justify-center gap-2 transition-all cursor-pointer ${
            mode === "phone"
              ? "bg-white dark:bg-[#0F2D1E] text-[#006830] dark:text-[#86efac] shadow-xs border border-[#3CB84C]/25"
              : "text-[#5E7A66] dark:text-[#86efac]/70 hover:text-[#004d24] dark:hover:text-white"
          }`}
        >
          <Phone className="w-4 h-4" /> Telefon
        </button>
      </div>

      {/* Email form */}
      {mode === "email" && (
        <form onSubmit={handleEmailContinue} noValidate className="space-y-4">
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
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError(null);
                  if (onClearAlreadyRegistered) onClearAlreadyRegistered();
                }}
                onBlur={handleEmailBlur}
                placeholder="email@example.com"
                autoFocus
                className={`w-full h-12 px-4 pl-11 pr-10 rounded-xl border bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#F0FDF4] placeholder:text-[#3B5443] dark:placeholder:text-[#86efac]/70 font-medium outline-none transition-all ${
                  hasEmailError
                    ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 text-red-800 dark:text-red-200"
                    : "border-[#E5EDE7] dark:border-[#1E4530] focus:border-[#3CB84C] focus:ring-2 focus:ring-[#3CB84C]/20"
                }`}
              />
              <Mail
                className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                  hasEmailError
                    ? "text-red-500"
                    : "text-[#3B5443] dark:text-[#86efac]/70"
                }`}
              />
            </div>

            {/* Email mavjud bo'lsa: qizil xabar va yashil Kirish tugmasi */}
            {emailAlreadyExists && (
              <div className="mt-1.5 flex items-center justify-between text-xs font-semibold animate-in fade-in slide-in-from-top-1 duration-150">
                <span className="text-red-600 dark:text-red-400 flex items-center gap-1.5 leading-tight">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
                  <span>{t("auth.already_registered_inline")}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onSwitchToLogin(typeof email === "string" ? email.trim() : "")}
                  className="text-[#006830] dark:text-[#3CB84C] hover:text-[#004d24] dark:hover:text-[#86efac] font-black underline decoration-[#006830]/40 dark:decoration-[#3CB84C]/40 underline-offset-2 flex items-center gap-0.5 ml-2 shrink-0 cursor-pointer transition-colors"
                >
                  <span>{t("auth.switch_to_login")}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Email formati noto'g'ri bo'lsa: maydon ostida qizil matn */}
            {!emailAlreadyExists && emailError && (
              <div className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 animate-in fade-in slide-in-from-top-1 duration-150">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500 mt-0.5" />
                <span className="leading-tight">{emailError}</span>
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
                  setPasswordError(null);
                }}
                placeholder={t("auth.password_placeholder")}
                className={`w-full h-12 px-4 pl-11 pr-12 rounded-xl border bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#F0FDF4] placeholder:text-[#3B5443] dark:placeholder:text-[#86efac]/70 font-medium outline-none transition-all ${
                  passwordError || (isPasswordWritten && !isPasswordValid)
                    ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 text-red-800 dark:text-red-200"
                    : isPasswordValid
                    ? "border-[#3CB84C] focus:border-[#3CB84C] focus:ring-2 focus:ring-[#3CB84C]/20"
                    : "border-[#E5EDE7] dark:border-[#1E4530] focus:border-[#3CB84C] focus:ring-2 focus:ring-[#3CB84C]/20"
                }`}
              />
              <Lock
                className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                  passwordError || (isPasswordWritten && !isPasswordValid)
                    ? "text-red-500"
                    : isPasswordValid
                    ? "text-[#006830] dark:text-[#3CB84C]"
                    : "text-[#3B5443] dark:text-[#86efac]/70"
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

            {/* Parol xatosi */}
            {passwordError && (
              <div className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 animate-in fade-in slide-in-from-top-1 duration-150">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500 mt-0.5" />
                <span className="leading-tight">{passwordError}</span>
              </div>
            )}

            {/* Parol talabi ko'rsatkichi */}
            <div className="mt-1.5 flex items-center gap-1.5 text-xs transition-colors duration-150">
              {!isPasswordWritten ? (
                <p className="text-[11px] font-medium text-[#5E7A66] dark:text-[#86efac]/70 flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full border border-[#8BA393] dark:border-[#5E7A66] inline-flex items-center justify-center shrink-0" />
                  <span>{t("auth.password_rule_hint")}</span>
                </p>
              ) : !isPasswordValid ? (
                <p className="text-[11px] font-bold text-red-500 dark:text-red-400 flex items-center gap-1.5 animate-in fade-in duration-150">
                  <span className="w-3.5 h-3.5 rounded-full bg-red-500 text-white inline-flex items-center justify-center shrink-0 text-[9px] font-black leading-none shadow-xs">
                    ✕
                  </span>
                  <span>{t("auth.password_rule_hint")}</span>
                </p>
              ) : (
                <p className="text-[11px] font-bold text-[#006830] dark:text-[#3CB84C] flex items-center gap-1.5 animate-in fade-in duration-150">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#006830] dark:bg-[#3CB84C] text-white inline-flex items-center justify-center shrink-0 shadow-xs">
                    <Check className="w-2.5 h-2.5 text-white stroke-[3.5]" />
                  </span>
                  <span>{t("auth.password_rule_hint")}</span>
                </p>
              )}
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
                <span>{t("auth.sending")}</span>
              </>
            ) : (
              <>
                <span>{t("auth.next_step")}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {/* Phone form */}
      {mode === "phone" && (
        <form onSubmit={handlePhoneSubmit} noValidate className="space-y-4">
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
                  setPhoneError(null);
                }}
                placeholder="+998901234567"
                required
                autoFocus
                className={`w-full h-12 px-4 pl-11 rounded-xl border bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#F0FDF4] placeholder:text-[#3B5443] dark:placeholder:text-[#86efac]/70 font-mono font-medium outline-none transition-all ${
                  phoneError
                    ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 text-red-800 dark:text-red-200"
                    : "border-[#E5EDE7] dark:border-[#1E4530] focus:border-[#3CB84C] focus:ring-2 focus:ring-[#3CB84C]/20"
                }`}
              />
              <Phone className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${phoneError ? "text-red-500" : "text-[#3B5443] dark:text-[#86efac]/70"}`} />
            </div>
            {phoneError && (
              <div className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 animate-in fade-in slide-in-from-top-1 duration-150">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500 mt-0.5" />
                <span className="leading-tight">{phoneError}</span>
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
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <span>{t("auth.send_code")}</span>
            )}
          </button>
        </form>
      )}

      {/* Social options */}
      <div className="mt-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E5EDE7] dark:bg-[#1E4530]" />
        <span className="text-[10px] font-extrabold text-[#5E7A66] dark:text-[#86efac] uppercase tracking-wider">
          {t("auth.or")}
        </span>
        <div className="h-px flex-1 bg-[#E5EDE7] dark:bg-[#1E4530]" />
      </div>

      <div className="mt-3 flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={onGoogleAuth}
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

        {hasTgBot && (
          <div ref={telegramRef} className="flex justify-center w-full min-h-[50px]" />
        )}
      </div>
    </div>
  );
};

export default Step1Credentials;
