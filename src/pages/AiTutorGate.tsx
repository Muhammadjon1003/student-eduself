import { useState } from "react";
import { ArrowLeft, Sparkles, Coins, Crown, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useAuth } from "@/contexts/AuthContext";
import AiTutor from "./AiTutor";
import CoinPurchaseDialog from "@/components/CoinPurchaseDialog";

const AiTutorGate = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { hasActive, purchase } = useEntitlements();
  const [open, setOpen] = useState(false);

  const isPro = profile?.is_pro && profile?.pro_expires_at && new Date(profile.pro_expires_at) > new Date();
  const unlocked = isPro || hasActive("ai_tutor");

  if (unlocked) return <AiTutor />;

  const handleBuy = async (): Promise<{ ok: boolean; message?: string }> => {
    const ok = await purchase("ai_tutor", 3, 24);
    if (!ok) return { ok: false, message: "Coin yetarli emas yoki xatolik" };
    return { ok: true, message: "AI Tutor 24 soatga ochildi 🎉" };
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto pb-24">
      <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate("/")} className="p-2 -ml-2"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="font-display font-black text-lg flex-1">AI Tutor</h1>
        <button onClick={() => navigate("/wallet")} className="flex items-center gap-1 bg-accent/10 px-3 py-1.5 rounded-xl">
          <Coins className="w-4 h-4 text-accent" />
          <span className="font-display font-extrabold text-accent text-sm">{profile?.gems || 0}</span>
        </button>
      </header>

      <div className="p-4 space-y-4">
        <div className="bg-gradient-to-br from-secondary via-primary to-accent rounded-3xl p-6 text-center text-primary-foreground shadow-elevated">
          <div className="w-20 h-20 rounded-full bg-primary-foreground/20 flex items-center justify-center mx-auto mb-3 backdrop-blur">
            <Sparkles className="w-10 h-10" />
          </div>
          <h2 className="font-display font-black text-2xl mb-2">AI Tutor kuniga</h2>
          <div className="inline-flex items-center gap-2 bg-primary-foreground/20 px-4 py-2 rounded-2xl backdrop-blur">
            <Coins className="w-5 h-5" /><span className="font-display font-black text-lg">3 coin / kun</span>
          </div>
          <p className="text-xs opacity-90 mt-3 font-semibold">24 soat davomida cheksiz savol-javob, roadmap, mashqlar va kod yozish.</p>
        </div>

        <button onClick={() => setOpen(true)}
          className="w-full btn-3d-green text-primary-foreground rounded-2xl p-4 flex items-center justify-center gap-2 font-display font-black">
          <Coins className="w-5 h-5" /> 3 coin bilan ochish (24 soat)
        </button>

        <button onClick={() => navigate("/pro")}
          className="w-full bg-gradient-to-r from-accent/15 to-secondary/15 border-2 border-accent/40 rounded-2xl p-4 flex items-center gap-3">
          <Crown className="w-6 h-6 text-accent" />
          <div className="text-left flex-1">
            <p className="font-display font-extrabold text-sm">Pro obuna — cheksiz</p>
            <p className="text-xs text-muted-foreground font-semibold">AI Tutor doim ochiq, hech qachon coin sarflamaysiz</p>
          </div>
        </button>

        <button onClick={() => navigate("/marketplace")}
          className="w-full text-center text-xs font-bold text-primary py-2">
          Coin yetarli emasmi? Marketplace'da bonuslar →
        </button>

        <ul className="bg-card rounded-2xl border-2 border-border p-4 space-y-2 text-xs font-semibold">
          <li className="flex items-center gap-2"><Lock className="w-4 h-4 text-muted-foreground" /> 24 soatlik kirish</li>
          <li className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-secondary" /> Roadmap, mashqlar, kod, fayl tahlili</li>
          <li className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-primary" /> Ovozli suhbat</li>
        </ul>
      </div>

      <CoinPurchaseDialog
        open={open}
        onClose={() => setOpen(false)}
        title="AI Tutor (24 soat)"
        description="24 soat davomida cheksiz savol berish, roadmap, mashqlar va kod yozish."
        cost={3}
        currentCoins={profile?.gems || 0}
        onConfirm={handleBuy}
        confirmLabel="Ochish"
        successTitle="AI Tutor ochildi 🎉"
      />
    </div>
  );
};

export default AiTutorGate;

