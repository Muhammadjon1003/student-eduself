import { useState, useEffect, useRef } from "react";
import { Mail, Phone, ArrowRight, RefreshCw, Loader2, AlertCircle } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface Step2VerificationProps {
  mode: "email" | "phone";
  destination: string; // email yoki telefon raqami
  loading: boolean;
  onVerify: (code: string) => Promise<boolean | void>;
  onSuccess: () => void;
  onResendCode: () => Promise<void>;
  onBack: () => void;
}

export const Step2Verification = ({
  mode,
  destination,
  loading,
  onVerify,
  onSuccess,
  onResendCode,
  onBack,
}: Step2VerificationProps) => {
  const { t } = useLanguage();
  const [code, setCode] = useState("");
  const [countdown, setCountdown] = useState(60);
  const [isResending, setIsResending] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  // Yangi holatlar: tekshirish, to'g'ri (wave animatsiyasi) va noto'g'ri (qizil hoshiyalar)
  const [isChecking, setIsChecking] = useState(false);
  const [isSuccessWave, setIsSuccessWave] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [animatingIndex, setAnimatingIndex] = useState<number | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  // Avtomatik fokus qilish
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // 60 soniyali ko'rinadigan orqaga hisoblash taymeri
  useEffect(() => {
    if (countdown <= 0) return;
    const interval = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [countdown]);

  // Tasdiqlashni ishga tushirish:
  // 1. Agar kod TO'G'RI bo'lsa -> 1-dan 6-gacha up/down to'lqin animatsiyasi bajariladi, so'ng davom etadi.
  // 2. Agar kod NOTO'G'RI bo'lsa -> animatsiya qilinmaydi, hoshiyalar QIZIL bo'ladi.
  const triggerVerify = async (codeToVerify: string) => {
    if (codeToVerify.length !== 6 || isChecking || isSuccessWave || loading) return;

    setVerificationError(null);
    setIsWrong(false);
    setIsChecking(true);

    try {
      // Backend/Supabase orqali kodni tekshirish
      await onVerify(codeToVerify);

      // KOD TO'G'RI BO'LSA (RIGHT):
      // 1-dan 6-gacha bo'lgan raqamlar yuqoriga va pastga to'lqin animatsiyasini bajaradi
      setIsSuccessWave(true);
      setIsWrong(false);

      // To'lqin to'liq bajarilishi uchun ~750ms kutamiz
      await new Promise((resolve) => setTimeout(resolve, 750));

      // So'ng keyingi bosqichga davom etadi (then continues)
      onSuccess();
    } catch (err: any) {
      // KOD NOTO'G'RI BO'LSA (WRONG):
      // To'lqin animatsiyasi qilinmaydi, barcha katak hoshiyalari QIZIL bo'ladi!
      setIsSuccessWave(false);
      setIsWrong(true);
      setVerificationError(err?.message || t("auth.error_invalid_otp") || "Kiritilgan kod noto'g'ri");

      // Qayta yozish uchun fokusni qaytaramiz
      setTimeout(() => inputRef.current?.focus(), 50);
    } finally {
      setIsChecking(false);
    }
  };

  // Input o'zgarishi: foydalanuvchi yozganda qizil xato holati tozalanadi
  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isSuccessWave || isChecking) return;

    const rawVal = e.target.value.replace(/\D/g, "").slice(0, 6);
    setCode(rawVal);
    setVerificationError(null);
    setIsWrong(false);

    // Yangi yozilgan raqam katagi uchun mikro elastik pop
    if (rawVal.length > code.length) {
      setAnimatingIndex(rawVal.length - 1);
      setTimeout(() => setAnimatingIndex(null), 250);
    }

    // 6 ta raqam to'liq yozilishi bilan avtomatik tekshiruvga yuborish
    if (rawVal.length === 6) {
      triggerVerify(rawVal);
    }
  };

  // Clipboard dan nusxa olib qo'yish (Paste) imkoniyati
  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (isSuccessWave || isChecking) return;

    const pasted = e.clipboardData.getData("text");
    const digits = pasted.replace(/\D/g, "").slice(0, 6);
    if (digits) {
      e.preventDefault();
      setCode(digits);
      setVerificationError(null);
      setIsWrong(false);
      if (digits.length === 6) {
        triggerVerify(digits);
      }
    }
  };

  // Kodni qayta yuborish
  const handleResend = async () => {
    if (countdown > 0 || isResending || loading || isChecking || isSuccessWave) return;
    setIsResending(true);
    setVerificationError(null);
    setIsWrong(false);
    try {
      await onResendCode();
      setCountdown(60);
      setCode("");
      setTimeout(() => inputRef.current?.focus(), 50);
    } catch (err: any) {
      setVerificationError(err?.message || "Kodni qayta yuborishda xatolik yuz berdi");
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length === 6 && !isChecking && !isSuccessWave) {
      triggerVerify(code);
    }
  };

  const isBusy = isChecking || isSuccessWave || loading;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Sarlavha va Yuborilgan manzil */}
      <div className="text-center flex flex-col items-center">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#F2F8F4] to-[#E5EDE7] dark:from-[#0C2418] dark:to-[#143B25] border border-[#3CB84C]/30 flex items-center justify-center text-[#006830] dark:text-[#3CB84C] mb-2.5 shadow-xs">
          {mode === "phone" ? (
            <Phone className="w-7 h-7 text-[#006830] dark:text-[#3CB84C]" />
          ) : (
            <Mail className="w-7 h-7 text-[#006830] dark:text-[#3CB84C]" />
          )}
        </div>

        <p className="text-xs text-[#5E7A66] dark:text-[#86efac]/80 font-medium">
          {mode === "phone" ? t("auth.code_sent_to_phone") : t("auth.code_sent_to_email")}
        </p>

        {/* Manzil nishoni (Badge) */}
        <div className="mt-1.5 px-3 py-1 rounded-xl bg-[#F2F7F3] dark:bg-[#0C2418] border border-[#3CB84C]/30 text-xs sm:text-sm font-mono font-bold text-[#006830] dark:text-[#86efac] max-w-full break-all">
          {destination}
        </div>
      </div>

      {/* 6 ta alohida raqamli kataklar (OTP Boxlar) */}
      <div
        className="relative pt-1 cursor-text select-none"
        onPaste={handlePaste}
        onClick={() => inputRef.current?.focus()}
      >
        {/*
          Yashirin, lekin to'liq qamrovchi <input>:
          - autoComplete="one-time-code" telefonlarda SMS orqali kelgan kodni 1 marta bosishda kiritadi (one-tap SMS autofill).
          - inputMode="numeric" telefonlarda faqat raqamli klaviaturani ochadi.
          - pattern="[0-9]*" raqamlarni filterlaydi.
          - autoFocus brauzer ochilishi bilan fokusni oladi.
        */}
        <input
          ref={inputRef}
          type="text"
          id="one-time-code"
          name="one-time-code"
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          value={code}
          onChange={handleCodeChange}
          disabled={isBusy}
          autoFocus
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 disabled:cursor-wait"
          aria-label="6 xonali tasdiqlash kodi"
        />

        {/* 6 ta vizual katak: to'g'ri bo'lsa up & down to'lqin animatsiyasi, noto'g'ri bo'lsa qizil hoshiyalar */}
        <div className={`grid grid-cols-6 gap-2 sm:gap-2.5 ${isWrong ? "animate-shake" : ""}`}>
          {[0, 1, 2, 3, 4, 5].map((index) => {
            const digit = code[index] || "";
            const isCurrent = index === code.length && code.length < 6;
            const isFilled = Boolean(digit);
            const isJustTyped = animatingIndex === index;

            return (
              <div
                key={index}
                style={
                  isSuccessWave
                    ? {
                        animationDelay: `${index * 65}ms`,
                      }
                    : undefined
                }
                className={`h-14 sm:h-16 rounded-2xl border-2 flex items-center justify-center font-mono font-black text-2xl select-none transition-all duration-150 ${
                  isSuccessWave
                    ? "animate-digit-wave border-[#3CB84C] bg-white dark:bg-[#0F2D1E] text-[#006830] dark:text-[#3CB84C] shadow-[0_4px_20px_rgba(60,184,76,0.35)] scale-102"
                    : isWrong
                    ? "border-red-500 bg-red-50/50 dark:bg-red-950/20 text-red-600 dark:text-red-400 ring-2 ring-red-500/20 shadow-xs"
                    : isJustTyped
                    ? "animate-digit-pop border-[#3CB84C] bg-white dark:bg-[#0F2D1E] text-[#006830] dark:text-[#F0FDF4] scale-105 ring-2 ring-[#3CB84C]/30"
                    : isCurrent
                    ? "border-[#3CB84C] bg-white dark:bg-[#0F2D1E] shadow-sm ring-2 ring-[#3CB84C]/20 scale-102"
                    : isFilled
                    ? "border-[#3CB84C]/70 bg-white dark:bg-[#0F2D1E] text-[#006830] dark:text-[#F0FDF4]"
                    : "border-[#E5EDE7] dark:border-[#1E4530] bg-[#F2F7F3] dark:bg-[#0C2418] text-[#5E7A66]"
                }`}
              >
                <span className={isJustTyped && !isSuccessWave ? "animate-digit-pop inline-block" : "inline-block"}>
                  {digit}
                </span>
                {isCurrent && !isSuccessWave && !isBusy && (
                  <span className="w-0.5 h-6 bg-[#3CB84C] animate-pulse rounded-full" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Xatolik xabari (kod noto'g'ri bo'lsa) */}
      {verificationError && (
        <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 animate-in fade-in slide-in-from-top-1 duration-150 text-center">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
          <span>{verificationError}</span>
        </div>
      )}

      {/* Asosiy Tasdiqlash tugmasi */}
      <button
        type="submit"
        disabled={code.length !== 6 || isBusy}
        className="w-full h-12 rounded-xl font-bold text-sm tracking-wide uppercase flex items-center justify-center gap-2 mt-2 bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] text-white shadow-[0_4px_14px_rgba(60,184,76,0.3)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isBusy ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t("auth.verifying")}</span>
          </>
        ) : (
          <>
            <span>{t("auth.verify")}</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>

      {/* Pastki yordamchi amallar: Qayta yuborish (60s countdown) va Emailni/Raqamni o'zgartirish */}
      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
        {/* Emailni yoki Raqamni o'zgartirish havolasi (imlo xatosi bo'lsa qaytib to'g'rilash) */}
        <button
          type="button"
          onClick={onBack}
          disabled={isBusy}
          className="font-bold text-[#5E7A66] dark:text-[#86efac]/80 hover:text-[#004d24] dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
        >
          {mode === "phone" ? t("auth.change_phone") : t("auth.change_email")}
        </button>

        {/* Ko'rinadigan “Qayta yuborish” taymeri (countdown 60s) */}
        <button
          type="button"
          onClick={handleResend}
          disabled={countdown > 0 || isResending || isBusy}
          className={`font-bold inline-flex items-center gap-1.5 transition-colors ${
            countdown > 0
              ? "text-[#8BA393] dark:text-[#5E7A66] cursor-not-allowed"
              : "text-[#006830] dark:text-[#3CB84C] hover:text-[#004d24] dark:hover:text-[#86efac] cursor-pointer underline decoration-[#006830]/30 underline-offset-2"
          }`}
        >
          {isResending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>
            {countdown > 0
              ? `${t("auth.resend_code")} (${countdown}s)`
              : t("auth.resend_code")}
          </span>
        </button>
      </div>
    </form>
  );
};

export default Step2Verification;
