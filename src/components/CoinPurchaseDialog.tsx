import { useState, useEffect, ReactNode } from "react";
import { Coins, X, Check, AlertTriangle, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

type Status = "confirm" | "loading" | "success" | "error";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  cost: number;
  currentCoins: number;
  onConfirm: () => Promise<{ ok: boolean; message?: string }>;
  confirmLabel?: string;
  successTitle?: string;
}

const CoinPurchaseDialog = ({
  open, onClose, title, description, cost, currentCoins, onConfirm,
  confirmLabel = "Tasdiqlash", successTitle = "Muvaffaqiyatli!",
}: Props) => {
  const [status, setStatus] = useState<Status>("confirm");
  const [message, setMessage] = useState<string>("");
  const navigate = useNavigate();
  const insufficient = currentCoins < cost;

  useEffect(() => {
    if (open) { setStatus("confirm"); setMessage(""); }
  }, [open]);

  if (!open) return null;

  const handleConfirm = async () => {
    if (insufficient) return;
    setStatus("loading");
    try {
      const res = await onConfirm();
      if (res.ok) {
        setStatus("success");
        setMessage(res.message || "Amal bajarildi.");
      } else {
        setStatus("error");
        setMessage(res.message || "Xatolik yuz berdi.");
      }
    } catch (e: any) {
      setStatus("error");
      setMessage(e?.message || "Xatolik yuz berdi.");
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-card rounded-t-3xl sm:rounded-3xl border-2 border-border w-full max-w-sm p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <h3 className="font-display font-black text-lg">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted -mr-1"><X className="w-5 h-5" /></button>
        </div>

        {status === "confirm" && (
          <>
            {description && <div className="text-sm text-muted-foreground font-medium">{description}</div>}
            <div className={`rounded-2xl p-4 border-2 ${insufficient ? "border-destructive/40 bg-destructive/5" : "border-accent/40 bg-accent/5"}`}>
              <div className="flex items-center justify-between text-sm font-bold">
                <span className="text-muted-foreground">Narxi</span>
                <span className="flex items-center gap-1 text-accent font-display font-black text-lg">
                  <Coins className="w-5 h-5" /> {cost}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold mt-2">
                <span className="text-muted-foreground">Sizda</span>
                <span className={`flex items-center gap-1 ${insufficient ? "text-destructive" : "text-foreground"}`}>
                  <Coins className="w-3.5 h-3.5" /> {currentCoins}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold mt-1 pt-2 border-t border-border">
                <span className="text-muted-foreground">Sotib olgandan keyin</span>
                <span className={`flex items-center gap-1 font-black ${insufficient ? "text-destructive" : "text-primary"}`}>
                  <Coins className="w-3.5 h-3.5" /> {Math.max(0, currentCoins - cost)}
                </span>
              </div>
            </div>

            {insufficient ? (
              <>
                <div className="flex items-center gap-2 bg-destructive/10 rounded-xl p-3 text-destructive">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <p className="text-xs font-bold">Coin yetarli emas. Yana {cost - currentCoins} coin kerak.</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={onClose} className="bg-muted rounded-xl py-3 font-bold text-sm">Yopish</button>
                  <button onClick={() => { onClose(); navigate("/marketplace"); }} className="btn-3d-green rounded-xl py-3 font-display font-extrabold text-sm">Coin topish</button>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button onClick={onClose} className="bg-muted rounded-xl py-3 font-bold text-sm">Bekor qilish</button>
                <button onClick={handleConfirm} className="btn-3d-green rounded-xl py-3 font-display font-extrabold text-sm flex items-center justify-center gap-1">
                  <Coins className="w-4 h-4" /> {confirmLabel}
                </button>
              </div>
            )}
          </>
        )}

        {status === "loading" && (
          <div className="py-8 flex flex-col items-center gap-3">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="text-sm font-bold text-muted-foreground">Jarayonda...</p>
          </div>
        )}

        {status === "success" && (
          <div className="py-4 flex flex-col items-center gap-3 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Check className="w-9 h-9 text-primary" />
            </div>
            <p className="font-display font-black text-lg">{successTitle}</p>
            <p className="text-sm text-muted-foreground font-semibold">{message}</p>
            <button onClick={onClose} className="w-full btn-3d-green rounded-xl py-3 font-display font-extrabold text-sm mt-2">OK</button>
          </div>
        )}

        {status === "error" && (
          <div className="py-4 flex flex-col items-center gap-3 text-center">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-9 h-9 text-destructive" />
            </div>
            <p className="font-display font-black text-lg">Xatolik</p>
            <p className="text-sm text-muted-foreground font-semibold">{message}</p>
            <div className="grid grid-cols-2 gap-2 w-full">
              <button onClick={onClose} className="bg-muted rounded-xl py-3 font-bold text-sm">Yopish</button>
              <button onClick={() => setStatus("confirm")} className="btn-3d-green rounded-xl py-3 font-display font-extrabold text-sm">Qayta urinish</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CoinPurchaseDialog;
