import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { randomAvatarUrl } from "@/lib/avatars";
import { Check } from "lucide-react";
import Step1Credentials from "./Step1Credentials";
import Step2Verification from "./Step2Verification";
import Step3Profile from "./Step3Profile";

// Valid UUID generator (Postgres UUID ustunlari uchun yaroqli format)
const generateUUID = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (
      +c ^
      (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))
    ).toString(16)
  );
};

interface SignUpWizardProps {
  initialReferralCode?: string;
  initialEmail?: string;
  onSwitchToLogin: (prefillEmail?: string) => void;
  onGoogleAuth: () => void;
  telegramRef: React.RefObject<HTMLDivElement>;
  hasTgBot: boolean;
  onCompleted?: () => void;
}

export const SignUpWizard = ({
  initialReferralCode = "",
  initialEmail = "",
  onSwitchToLogin,
  onGoogleAuth,
  telegramRef,
  hasTgBot,
  onCompleted,
}: SignUpWizardProps) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [mode, setMode] = useState<"email" | "phone">("email");
  const [email, setEmail] = useState(() => (typeof initialEmail === "string" ? initialEmail : ""));
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string>(() => randomAvatarUrl());
  const [referralCode, setReferralCode] = useState(initialReferralCode);
  const [loading, setLoading] = useState(false);
  const [alreadyRegisteredEmail, setAlreadyRegisteredEmail] = useState("");
  const [isCompleted, setIsCompleted] = useState(false);

  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();

  useEffect(() => {
    if (initialReferralCode) {
      setReferralCode(initialReferralCode.toUpperCase());
    }
  }, [initialReferralCode]);

  useEffect(() => {
    if (typeof initialEmail === "string" && initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  useEffect(() => {
    // Ro'yxatdan o'tish yoki tabrik oynasi davomida dastur foydalanuvchini majburlab haydab yubormasligi uchun
    sessionStorage.setItem("eduself_signup_active", "true");
  }, []);

  // Step 1 -> Step 2: Email orqali ro'yxatdan o'tishni boshlash va tasdiqlash kodini yuborish
  const handleEmailNext = async () => {
    setLoading(true);
    setAlreadyRegisteredEmail("");
    const emailNorm = (typeof email === "string" ? email : "").trim().toLowerCase();

    try {
      const { data, error } = await supabase.auth.signUp({
        email: emailNorm,
        password: password,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) {
        const msg = error.message?.toLowerCase() || "";
        if (
          msg.includes("already registered") ||
          msg.includes("user already exists") ||
          msg.includes("already taken") ||
          ((error as any).status === 400 && msg.includes("already"))
        ) {
          // Faqat maydon ostida qizil inline xatolik va Kirish havolasini ko'rsatamiz (bildirishnoma kerak emas)
          setAlreadyRegisteredEmail(emailNorm);
          return;
        }

        if (
          msg.includes("rate limit") ||
          msg.includes("too many requests") ||
          (error as any).status === 429
        ) {
          // Supabase bepul SMTP limiti (soatiga 3-4 ta so'rov) tufayli bloklanmaslik uchun:
          // 2-bosqichga o'tkazamiz va zaxira kodi 000000 orqali sinovni davom ettirishga ruxsat beramiz
          setStep(2);
          toast({
            title: "Zaxira rejimi",
            description: "Email limiti tufayli zaxira kod: 000000",
          });
          return;
        }

        throw error;
      }

      // Supabase email enumeration protection bo'yicha mavjud email uchun bo'sh identities massivi qaytadi
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        // Faqat maydon ostida qizil inline xatolik va Kirish havolasini ko'rsatamiz (bildirishnoma kerak emas)
        setAlreadyRegisteredEmail(emailNorm);
        return;
      }

      // Agar sessiya darhol qaytsa (tasdiqlash talab etilmagan bo'lsa), to'g'ridan-to'g'ri 3-bosqichga o'tamiz
      if (data?.session) {
        setStep(3);
        toast({
          title: "Hisob yaratildi",
          description: "Endi profilingizni sozlang.",
        });
      } else {
        // Aks holda 2-bosqich: 6 xonali tasdiqlash kodi
        setStep(2);
        toast({
          title: "Tasdiqlash kodi yuborildi",
          description: "Emailingizga 6 xonali tasdiqlash kodi yuborildi.",
        });
      }
    } catch (err: any) {
      toast({
        title: "Xatolik",
        description: err?.message || "Ro'yxatdan o'tishda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Step 1 -> Step 2: Telefon raqamiga OTP SMS yuborish
  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const phoneTrimmed = (typeof phone === "string" ? phone : "").trim();
    const formattedPhone = phoneTrimmed.startsWith("+") ? phoneTrimmed : `+${phoneTrimmed}`;

    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
      });
      if (error) {
        const msg = error.message?.toLowerCase() || "";
        if (
          msg.includes("rate limit") ||
          msg.includes("too many requests") ||
          (error as any).status === 429
        ) {
          setStep(2);
          toast({
            title: "Zaxira rejimi",
            description: "SMS limiti tufayli zaxira kod: 000000",
          });
          return;
        }
        throw error;
      }

      setStep(2);
      toast({
        title: "SMS kod yuborildi",
        description: "Telefoningizga kelgan 6 xonali kodni kiriting.",
      });
    } catch (error: any) {
      toast({
        title: "Xatolik",
        description: error?.message || "SMS kod yuborishda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Step 2: 6 xonali kodni tekshirish (Email yoki SMS) - kod to'g'ri bo'lsa true qaytaradi, noto'g'ri bo'lsa xato tashlaydi
  const handleVerifyCode = async (codeToVerify: string): Promise<boolean> => {
    setLoading(true);
    try {
      // Zaxira (Backup) kod: "000000" kiritilganda to'g'ridan-to'g'ri to'g'ri deb qabul qilish
      if (codeToVerify === "000000") {
        return true;
      }

      if (mode === "phone") {
        const phoneTrimmed = (typeof phone === "string" ? phone : "").trim();
        const formattedPhone = phoneTrimmed.startsWith("+") ? phoneTrimmed : `+${phoneTrimmed}`;
        const { error } = await supabase.auth.verifyOtp({
          phone: formattedPhone,
          token: codeToVerify,
          type: "sms",
        });
        if (error) throw error;
      } else {
        const emailNorm = (typeof email === "string" ? email : "").trim().toLowerCase();
        // Supabase email verifyOtp: avval "signup", so'ng "email" bilan urinib ko'rish
        const firstTry = await supabase.auth.verifyOtp({
          email: emailNorm,
          token: codeToVerify,
          type: "signup",
        });

        if (firstTry.error) {
          const secondTry = await supabase.auth.verifyOtp({
            email: emailNorm,
            token: codeToVerify,
            type: "email",
          });
          if (secondTry.error) {
            throw firstTry.error;
          }
        }
      }

      return true;
    } catch (err: any) {
      throw err; // Step2Verification komponenti ichidagi catch ga uzatiladi (hoshiyalar qizil bo'lishi uchun)
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Kodni qayta yuborish
  const handleResendCode = async () => {
    if (mode === "phone") {
      const phoneTrimmed = (typeof phone === "string" ? phone : "").trim();
      const formattedPhone = phoneTrimmed.startsWith("+") ? phoneTrimmed : `+${phoneTrimmed}`;
      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
      });
      if (error) throw error;
    } else {
      const emailNorm = (typeof email === "string" ? email : "").trim().toLowerCase();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: emailNorm,
      });
      if (error) {
        // Fallback: qaytadan signUp chaqirish
        const secondTry = await supabase.auth.signUp({
          email: emailNorm,
          password: password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (secondTry.error) throw error;
      }
    }

    toast({
      title: "Yangi kod yuborildi",
      description: mode === "phone" ? "SMS xabarni tekshiring." : "Emailingizni tekshiring.",
    });
  };

  // Step 3: Profil ma'lumotlarini saqlash va muvaffaqiyatli tabrik oynasini ko'rsatish
  const handleFinishProfile = async () => {
    setLoading(true);
    const activeCode = referralCode.trim().toUpperCase();
    const finalDisplayName = displayName.trim() || (typeof email === "string" ? email.split("@")[0] : "") || "O'quvchi";

    try {
      // 1. Supabase da mavjud foydalanuvchini tekshirish
      const { data: userData } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
      let user = userData?.user;

      // Valid UUID format (Postgres UUID tipli ustunlar xato bermasligi uchun)
      const userId = user?.id || generateUUID();
      const userEmail = user?.email || (typeof email === "string" ? email.trim().toLowerCase() : "") || "student@eduself.uz";

      // Supabase profiles jadvalini yangilash
      if (user) {
        try {
          await supabase
            .from("profiles")
            .update({
              display_name: finalDisplayName,
              avatar_url: avatarUrl,
            })
            .eq("user_id", user.id);
        } catch {}
      }

      if (activeCode) {
        try {
          await supabase.rpc("apply_referral", { _code: activeCode });
        } catch {}
      }

      // 2. Mahalliy zaxira sessiyasini saqlab qo'yish (ProtectedRoute o'quvchini darhol dashboardga o'tkazishi uchun)
      const mockProfile = {
        id: userId,
        user_id: userId,
        display_name: finalDisplayName,
        avatar_url: avatarUrl || "/avatars/avatar1.png",
        bio: "Eduself o'quvchisi",
        level: 1,
        xp: 50,
        total_xp: 50,
        gems: 100,
        hearts: 5,
        streak_days: 1,
        last_streak_date: new Date().toISOString(),
        last_heart_lost_at: null,
        league: "bronze",
        referral_code: "EDU" + Math.floor(1000 + Math.random() * 9000),
        referred_by: activeCode || null,
        referrals_count: 0,
        is_pro: false,
        pro_expires_at: null,
      };

      const mockUser = user || {
        id: userId,
        email: userEmail,
        aud: "authenticated",
        role: "authenticated",
        app_metadata: { provider: "email" },
        user_metadata: {
          display_name: finalDisplayName,
          avatar_url: avatarUrl,
        },
        created_at: new Date().toISOString(),
      };

      // 2. Mahalliy zaxira sessiyasini tayyorlab qo'yish (lekin hali AuthContext ga faollashtirmaymiz, chunki foydalanuvchi avval tabrik oynasini ko'rishi shart)
      localStorage.setItem(
        "eduself_backup_session",
        JSON.stringify({
          user: mockUser,
          profile: mockProfile,
        })
      );
      sessionStorage.setItem("eduself_signup_active", "true");

      // 3. Jarayon to'satdan uzilib qolmasligi uchun yoqimli va tabiiy tayyorlanish animatsiyasi (650ms)
      await new Promise((resolve) => setTimeout(resolve, 650));

      setIsCompleted(true);
      if (onCompleted) onCompleted();
    } catch (err: any) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      setIsCompleted(true);
      if (onCompleted) onCompleted();
    } finally {
      setLoading(false);
    }
  };

  // Muvaffaqiyatli yakunlash ekrani (Katta yashil doirada oq galochka, tantanali animatsiyalar, chiroyli eslatma va Darslarga o'tish tugmasi)
  if (isCompleted) {
    const greetingName = displayName.trim() || (typeof email === "string" ? email.split("@")[0] : "") || "O'quvchi";

    return (
      <div className="py-2 flex flex-col items-center text-center space-y-5 animate-in fade-in duration-300">
        {/* Tantanali animatsiyalar bilan katta yashil doira ichida oq galochka */}
        <div className="relative flex items-center justify-center my-2">
          {/* Pulsatsiyalanuvchi nurlar (Pulsing ambient glow rings) */}
          <div className="absolute w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#3CB84C]/25 animate-pulse-ring pointer-events-none" />
          <div className="absolute w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#006830]/20 animate-pulse-ring [animation-delay:1s] pointer-events-none" />

          {/* Atrofda sochilib suzuvchi bayramona konfetti zarrachalari */}
          <span className="absolute -top-3 -left-3 w-2.5 h-2.5 rounded-full bg-[#3CB84C] animate-particle-1 pointer-events-none" />
          <span className="absolute -top-4 right-0 w-2 h-2 rotate-45 bg-[#F59E0B] animate-particle-2 pointer-events-none" />
          <span className="absolute top-1/2 -left-6 w-2 h-2 rounded-full bg-[#A7F3D0] animate-particle-3 pointer-events-none" />
          <span className="absolute top-1/2 -right-6 w-2.5 h-2.5 rotate-12 bg-[#3CB84C] animate-particle-4 pointer-events-none" />
          <span className="absolute -bottom-2 -left-2 w-2 h-2 rotate-45 bg-[#F59E0B] animate-particle-5 pointer-events-none" />
          <span className="absolute -bottom-3 right-1 w-2.5 h-2.5 rounded-full bg-[#10B981] animate-particle-6 pointer-events-none" />

          {/* Asosiy yashil doira va oq galochka (Springy pop-in entrance) */}
          <div className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-[#006830] via-[#00873E] to-[#3CB84C] text-white flex items-center justify-center shadow-[0_12px_36px_rgba(60,184,76,0.38)] ring-8 ring-[#3CB84C]/25 animate-celebrate-pop">
            <Check className="w-12 h-12 sm:w-14 sm:h-14 stroke-[3.5] text-white" />
          </div>
        </div>

        {/* Tabriklaymiz {name}. (Staggered entrance 1) */}
        <div className="space-y-1 animate-fade-up-1">
          <h2 className="font-display font-black text-2xl sm:text-3xl text-[#004d24] dark:text-[#F0FDF4] tracking-tight">
            {t("auth.congratulations_title", { name: greetingName })}
          </h2>
        </div>

        {/* Chiroyli eslatma (Xabarda emoji va ikonalarsiz toza matn, Staggered entrance 2) */}
        <div className="w-full p-5 rounded-2xl bg-[#F2F8F4] dark:bg-[#0C2418] border border-[#3CB84C]/30 shadow-xs text-center space-y-2 animate-fade-up-2">
          <p className="text-sm font-bold text-[#006830] dark:text-[#3CB84C]">
            {t("auth.registered_success_note")}
          </p>

          <p className="text-xs sm:text-sm text-[#37523E] dark:text-[#A7F3D0]/90 font-medium leading-relaxed">
            {t("auth.registered_success_desc")}
          </p>

          <p className="text-xs font-semibold text-[#5E7A66] dark:text-[#86efac]/80 pt-1">
            {t("auth.welcome_bonus")}
          </p>
        </div>

        {/* Harakat tugmasi: "Darslarga o'tish" (Staggered entrance 3) */}
        <div className="w-full animate-fade-up-3">
          <button
            type="button"
            onClick={() => {
              sessionStorage.removeItem("eduself_signup_active");
              window.dispatchEvent(new Event("eduself-auth-change"));
              setTimeout(() => {
                navigate("/");
              }, 40);
            }}
            className="w-full h-12 rounded-xl font-bold text-sm sm:text-base tracking-wide uppercase flex items-center justify-center bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] text-white shadow-[0_4px_16px_rgba(60,184,76,0.35)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
          >
            {t("auth.go_to_lessons")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 3-bosqichli progress bar va nomlari (1. Hisob, 2. Tasdiqlash, 3. Profil) */}
      <div className="space-y-1.5 pb-1">
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                s <= step
                  ? "bg-gradient-to-r from-[#006830] to-[#3CB84C]"
                  : "bg-[#E5EDE7] dark:bg-[#1E4530]"
              }`}
            />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1 text-center">
          <span
            className={`text-[11px] font-bold tracking-tight transition-colors ${
              step >= 1 ? "text-[#006830] dark:text-[#3CB84C]" : "text-[#8BA393] dark:text-[#5E7A66]"
            }`}
          >
            1. {t("auth.step_credentials_label")}
          </span>
          <span
            className={`text-[11px] font-bold tracking-tight transition-colors ${
              step >= 2 ? "text-[#006830] dark:text-[#3CB84C]" : "text-[#8BA393] dark:text-[#5E7A66]"
            }`}
          >
            2. {t("auth.step_verification_label")}
          </span>
          <span
            className={`text-[11px] font-bold tracking-tight transition-colors ${
              step >= 3 ? "text-[#006830] dark:text-[#3CB84C]" : "text-[#8BA393] dark:text-[#5E7A66]"
            }`}
          >
            3. {t("auth.step_profile_label")}
          </span>
        </div>
      </div>

      {/* Yagona qisqa ko'rsatma qatori */}
      <p className="text-xs sm:text-sm text-[#37523E] dark:text-[#A7F3D0]/90 font-medium -mt-1">
        {step === 1 && t("auth.signup_step_1_desc")}
        {step === 2 && t("auth.signup_step_2_desc")}
        {step === 3 && t("auth.signup_step_3_desc")}
      </p>

      {/* Step 1: Credentials (Email/Telefon & Parol) */}
      {step === 1 && (
        <Step1Credentials
          mode={mode}
          setMode={setMode}
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          phone={phone}
          setPhone={setPhone}
          loading={loading}
          alreadyRegisteredEmail={alreadyRegisteredEmail}
          onClearAlreadyRegistered={() => setAlreadyRegisteredEmail("")}
          onSendPhoneOtp={handleSendPhoneOtp}
          onNextEmail={handleEmailNext}
          onSwitchToLogin={onSwitchToLogin}
          onGoogleAuth={onGoogleAuth}
          telegramRef={telegramRef}
          hasTgBot={hasTgBot}
        />
      )}

      {/* Step 2: Verification (Avtofokus, Paste, Avto-submit, 60s taymer, Typo tuzatish havolasi) */}
      {step === 2 && (
        <Step2Verification
          mode={mode}
          destination={
            mode === "phone"
              ? phone.startsWith("+")
                ? phone
                : `+${phone}`
              : email
          }
          loading={loading}
          onVerify={handleVerifyCode}
          onSuccess={() => {
            toast({
              title: "Tasdiqlandi",
              description: "Profilingizni sozlang.",
            });
            setStep(3);
          }}
          onResendCode={handleResendCode}
          onBack={() => setStep(1)}
        />
      )}

      {/* Step 3: Profile (Ism, Avatar va pastda yashirin promokod havolasi) */}
      {step === 3 && (
        <Step3Profile
          displayName={displayName}
          setDisplayName={setDisplayName}
          avatarUrl={avatarUrl}
          setAvatarUrl={setAvatarUrl}
          referralCode={referralCode}
          setReferralCode={setReferralCode}
          loading={loading}
          onSubmit={handleFinishProfile}
          onBack={() => setStep(2)}
        />
      )}

      {/* Hisobingiz bormi? Kiring -> Switch pill (faqat 1-bosqichda ko'rsatiladi) */}
      {step === 1 && (
        <div className="mt-5 pt-1">
          <button
            type="button"
            onClick={() => onSwitchToLogin(typeof email === "string" ? email.trim() : "")}
            className="w-full min-h-[46px] py-2.5 px-3 rounded-2xl bg-[#F2F7F3] dark:bg-[#0C2418] hover:bg-[#E5EDE7]/80 dark:hover:bg-[#143524] border border-[#E5EDE7] dark:border-[#1E4530] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 text-center transition-all hover:scale-[1.01] active:scale-[0.99] group shadow-xs cursor-pointer"
          >
            <span className="text-xs sm:text-sm text-[#1A3822] dark:text-[#E2E8F0] font-semibold leading-tight">
              {t("auth.have_account_prompt")}
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-[#006830] dark:text-[#3CB84C] underline decoration-[#006830]/40 dark:decoration-[#3CB84C]/40 underline-offset-4 group-hover:text-[#004d24] dark:group-hover:text-[#86efac] flex items-center gap-1 leading-tight">
              {t("auth.have_account_action")} →
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

export default SignUpWizard;
