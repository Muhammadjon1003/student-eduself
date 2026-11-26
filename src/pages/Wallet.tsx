import { ArrowLeft, Coins, TrendingUp, TrendingDown, Gift, Sparkles, Heart, Crown, Users, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useMemo } from "react";

type Tx = {
  id: string;
  kind: string;
  amount: number;
  balance_after: number;
  description: string | null;
  metadata: any;
  created_at: string;
};

const KIND_META: Record<string, { label: string; icon: any; color: string }> = {
  earn_xp: { label: "XP mukofoti", icon: Sparkles, color: "text-primary" },
  weekly_bonus: { label: "Haftalik bonus", icon: Gift, color: "text-accent" },
  referral: { label: "Referral", icon: Users, color: "text-secondary" },
  purchase: { label: "Sotib olish", icon: Zap, color: "text-destructive" },
  refill_hearts: { label: "Jonlarni to'ldirish", icon: Heart, color: "text-destructive" },
  pro_purchase: { label: "Pro obuna", icon: Crown, color: "text-accent" },
  refund: { label: "Qaytarish", icon: Coins, color: "text-primary" },
};

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleString("uz-UZ", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
};

const Wallet = () => {
  const navigate = useNavigate();
  const { profile, user } = useAuth();

  const { data: txs = [], isLoading } = useQuery({
    queryKey: ["coin-tx", user?.id],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("coin_transactions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      return (data || []) as Tx[];
    },
    enabled: !!user,
  });

  const stats = useMemo(() => {
    const earned = txs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const spent = txs.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    return { earned, spent };
  }, [txs]);

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto lg:max-w-2xl pb-24">
      <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="font-display font-black text-lg flex-1">Coin tarixi</h1>
        <button onClick={() => navigate("/marketplace")} className="flex items-center gap-1 bg-accent/10 px-3 py-1.5 rounded-xl">
          <Coins className="w-5 h-5 text-accent" />
          <span className="font-display font-extrabold text-accent">{profile?.gems || 0}</span>
        </button>
      </header>

      <div className="px-4 py-4 space-y-4">
        <div className="bg-gradient-to-br from-accent via-accent/80 to-primary rounded-3xl p-5 text-primary-foreground shadow-elevated">
          <p className="text-xs font-bold opacity-90">Hozirgi balans</p>
          <div className="flex items-center gap-2 mt-1">
            <Coins className="w-8 h-8" />
            <span className="font-display font-black text-4xl">{profile?.gems || 0}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <div className="bg-primary-foreground/15 rounded-xl p-2.5 backdrop-blur">
              <div className="flex items-center gap-1 text-xs font-bold opacity-90"><TrendingUp className="w-3.5 h-3.5" /> Jami kirim</div>
              <p className="font-display font-black text-lg">+{stats.earned}</p>
            </div>
            <div className="bg-primary-foreground/15 rounded-xl p-2.5 backdrop-blur">
              <div className="flex items-center gap-1 text-xs font-bold opacity-90"><TrendingDown className="w-3.5 h-3.5" /> Jami chiqim</div>
              <p className="font-display font-black text-lg">−{stats.spent}</p>
            </div>
          </div>
        </div>

        <div>
          <h2 className="font-display font-black text-sm mb-2 text-foreground px-1">Harakatlar</h2>
          {isLoading ? (
            <div className="text-center py-10 text-sm text-muted-foreground">Yuklanmoqda...</div>
          ) : txs.length === 0 ? (
            <div className="bg-card rounded-2xl border-2 border-dashed border-border p-8 text-center">
              <Coins className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
              <p className="font-display font-extrabold text-sm">Hali harakat yo'q</p>
              <p className="text-xs text-muted-foreground font-semibold mt-1">XP to'plang yoki marketplace'dan boshlang.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {txs.map((t) => {
                const meta = KIND_META[t.kind] || { label: t.kind, icon: Coins, color: "text-foreground" };
                const Icon = meta.icon;
                const positive = t.amount > 0;
                return (
                  <div key={t.id} className="bg-card rounded-2xl p-3 border-2 border-border flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-xl bg-muted flex items-center justify-center shrink-0 ${meta.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-extrabold text-sm truncate">{t.description || meta.label}</p>
                      <p className="text-[11px] text-muted-foreground font-semibold">{meta.label} · {formatDate(t.created_at)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`font-display font-black text-sm ${positive ? "text-primary" : "text-destructive"}`}>
                        {positive ? "+" : ""}{t.amount}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-bold flex items-center justify-end gap-0.5">
                        <Coins className="w-2.5 h-2.5" /> {t.balance_after}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Wallet;
