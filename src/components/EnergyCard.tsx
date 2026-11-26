import { useState } from "react";
import { Zap, Heart, Coins, Crown } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import CoinPurchaseDialog from "./CoinPurchaseDialog";

interface EnergyCardProps {
  current: number;
  max: number;
}

const EnergyCard = ({ current, max }: EnergyCardProps) => {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const isPro = profile?.is_pro && profile.pro_expires_at && new Date(profile.pro_expires_at) > new Date();

  const handleRefill = async (): Promise<{ ok: boolean; message?: string }> => {
    const { error } = await (supabase as any).rpc("refill_hearts_with_coin");
    if (error) {
      return { ok: false, message: error.message.includes("not enough") ? "Coin yetarli emas" : error.message };
    }
    await refreshProfile();
    return { ok: true, message: isPro ? "Pro orqali bepul to'ldirildi ❤️" : "1 coin yechildi. Jonlar 5/5 ❤️" };
  };

  const handleProRefill = async () => {
    const { error } = await (supabase as any).rpc("refill_hearts_with_coin");
    if (error) { toast({ title: "Xatolik", description: error.message, variant: "destructive" }); return; }
    await refreshProfile();
    toast({ title: "Jonlar to'ldirildi! ❤️", description: "Pro foydalanuvchilar uchun bepul" });
    setOpen(false);
  };

  return (
    <>
      <div className="bg-white dark:bg-[#0F2D1E] rounded-2xl p-5 border border-[#E5EDE7] dark:border-[#1E4530] shadow-card hover:shadow-hover transition-all duration-300">
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
              <Heart className="w-5 h-5 text-red-500 fill-red-500 animate-pulse-scale" />
            </div>
            <div>
              <h3 className="font-display font-extrabold text-[#004d24] dark:text-[#F0FDF4] text-sm">Jonlar</h3>
              <p className="text-xs text-[#5E7A66] dark:text-[#86efac]/75 font-medium">Test ishlash uchun kerak</p>
            </div>
          </div>
          <div className="flex items-baseline gap-0.5 font-mono">
            <span className="text-xl font-bold text-red-500">{current}</span>
            <span className="text-xs text-[#5E7A66] dark:text-[#86efac]/70 font-semibold">/{max}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 justify-center py-1">
          {Array.from({ length: max }).map((_, i) => (
            <Heart key={i}
              className={`w-7 h-7 transition-all duration-300 ${
                i < current ? "text-red-500 fill-red-500 drop-shadow-[0_2px_8px_rgba(239,68,68,0.35)]" : "text-zinc-200 dark:text-zinc-700 fill-zinc-200 dark:fill-zinc-700"
              }`}
              style={{ animationDelay: `${i * 100}ms`, animation: i < current ? "bounce-in 0.5s ease-out both" : undefined }}
            />
          ))}
        </div>

        <div className="mt-3.5 flex items-center justify-between bg-[#3CB84C]/10 dark:bg-[#3CB84C]/15 border border-[#3CB84C]/25 rounded-xl px-3.5 py-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#006830] dark:text-emerald-300" />
            <span className="text-xs font-bold text-[#006830] dark:text-emerald-300">Har 30 daqiqada 1 jon</span>
          </div>
          <button onClick={() => isPro ? handleProRefill() : setOpen(true)} disabled={current >= max}
            className="btn-emerald-primary px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase transition-all disabled:opacity-40">
            To'ldirish
          </button>
        </div>

        {!isPro && (
          <button onClick={() => navigate("/pro")} className="mt-2.5 w-full flex items-center justify-center gap-1.5 text-xs font-bold text-[#006830] dark:text-emerald-300 hover:text-[#3CB84C] py-1 transition-colors">
            <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> Pro bilan cheksiz to'ldirish
          </button>
        )}
      </div>

      <CoinPurchaseDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Jonlarni to'ldirish"
        description={<>5/5 jonni to'liq to'ldirib olasiz. Pro foydalanuvchilar uchun <b>bepul</b>.</>}
        cost={1}
        currentCoins={profile?.gems || 0}
        onConfirm={handleRefill}
        confirmLabel="1 coin bilan"
        successTitle="Jonlar to'ldirildi!"
      />
    </>
  );
};

export default EnergyCard;

