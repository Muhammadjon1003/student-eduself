import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Mail, CheckCircle2, ArrowRight, Loader2, KeyRound } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { sendPasswordResetEmail } from "@/services/authRecovery";

interface ForgotPasswordModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialEmail?: string;
}

export const ForgotPasswordModal = ({
  open,
  onOpenChange,
  initialEmail = "",
}: ForgotPasswordModalProps) => {
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

  useEffect(() => {
    if (open) {
      setEmail(initialEmail);
      setIsSubmitted(false);
    }
  }, [open, initialEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    const result = await sendPasswordResetEmail(email);
    setLoading(false);

    if (result.success) {
      setIsSubmitted(true);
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-white dark:bg-[#0F2D1E] border border-[#E5EDE7] dark:border-[#1E4530] rounded-3xl p-6 sm:p-8 shadow-card">
        {!isSubmitted ? (
          <>
            <DialogHeader className="text-left space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#F2F8F4] dark:bg-[#0C2418] border border-[#E5EDE7] dark:border-[#1E4530] flex items-center justify-center text-[#006830] dark:text-[#3CB84C] mb-1 shadow-xs">
                <KeyRound className="w-6 h-6" />
              </div>
              <DialogTitle className="font-display font-black text-2xl text-[#004d24] dark:text-[#F0FDF4] tracking-tight">
                {t("auth.reset_password_title")}
              </DialogTitle>
              <DialogDescription className="text-sm font-medium text-[#37523E] dark:text-[#A7F3D0]/90 leading-relaxed">
                {t("auth.reset_password_desc")}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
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
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    autoFocus
                    className="w-full h-12 px-4 pl-11 rounded-xl border border-[#E5EDE7] dark:border-[#1E4530] bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#F0FDF4] placeholder:text-[#3B5443] dark:placeholder:text-[#86efac]/70 font-medium focus:border-[#3CB84C] focus:ring-2 focus:ring-[#3CB84C]/20 outline-none transition-all"
                  />
                  <Mail className="w-4 h-4 text-[#3B5443] dark:text-[#86efac]/70 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="flex-1 h-12 rounded-xl font-bold text-xs uppercase text-[#37523E] dark:text-[#A7F3D0] bg-[#F2F7F3] dark:bg-[#0C2418] hover:bg-[#E5EDE7] dark:hover:bg-[#153D27] transition-all"
                >
                  {t("common.cancel") || "Bekor qilish"}
                </button>
                <button
                  type="submit"
                  disabled={loading || !email}
                  className="flex-[1.5] h-12 rounded-xl font-bold text-xs uppercase text-white bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] shadow-[0_4px_14px_rgba(60,184,76,0.3)] hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>{t("auth.reset_password_btn")}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="py-4 text-center flex flex-col items-center">
            <div className="w-16 h-16 rounded-3xl bg-[#F2F8F4] dark:bg-[#0C2418] text-[#006830] dark:text-[#3CB84C] flex items-center justify-center mb-4 shadow-xs">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h3 className="font-display font-black text-2xl text-[#004d24] dark:text-[#F0FDF4] mb-2">
              {t("auth.reset_password_title")}
            </h3>
            <p className="text-sm font-medium text-[#37523E] dark:text-[#A7F3D0]/90 max-w-xs mb-6 leading-relaxed">
              {t("auth.reset_password_success")}
            </p>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="w-full h-12 rounded-xl font-bold text-xs uppercase text-white bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-all"
            >
              OK
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ForgotPasswordModal;
