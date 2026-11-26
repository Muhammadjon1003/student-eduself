import { useState } from "react";
import { ArrowLeft, Coins, Moon, Sparkles, Bell, Snowflake, Zap, Shield, Crown, Star, Heart, Eye, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useTheme } from "@/contexts/ThemeContext";
import CoinPurchaseDialog from "@/components/CoinPurchaseDialog";

type Item = {
  kind: string;
  name: string;
  desc: string;
  cost: number;
  duration_hours?: number;
  uses?: number;
  meta?: Record<string, any>;
  icon: any;
  color: string;
};

const ITEMS: { section: string; items: Item[] }[] = [
  {
    section: "Tema va ko'rinish",
    items: [
      { kind: "theme_dark", name: "Qora tema (1 hafta)", desc: "Dark mode'ni 7 kunga yoqing", cost: 1, duration_hours: 24 * 7, icon: Moon, color: "bg-[#1e293b]" },
      { kind: "profile_frame_gold", name: "Oltin profil ramkasi", desc: "Profilingiz ajralib tursin (30 kun)", cost: 8, duration_hours: 24 * 30, meta: { color: "gold" }, icon: Crown, color: "bg-accent" },
      { kind: "profile_frame_neon", name: "Neon ramka", desc: "Animatsion neon ramka (30 kun)", cost: 12, duration_hours: 24 * 30, meta: { color: "neon" }, icon: Sparkles, color: "bg-secondary" },
    ],
  },
  {
    section: "Funksiyalar",
    items: [
      { kind: "ai_tutor", name: "AI Tutor (1 kun)", desc: "Cheksiz savol berish", cost: 3, duration_hours: 24, icon: Sparkles, color: "bg-secondary" },
      { kind: "uni_prediction", name: "Universitet ehtimoli (1 ko'rish)", desc: "Bitta OTM ga kirish ehtimoli", cost: 10, uses: 1, icon: Eye, color: "bg-primary" },
      { kind: "reminders", name: "O'qish eslatmalari (1 hafta)", desc: "Kunlik push-eslatmalar", cost: 2, duration_hours: 24 * 7, icon: Bell, color: "bg-info" },
    ],
  },
  {
    section: "Boost va himoya",
    items: [
      { kind: "xp_boost_2x", name: "2x XP (24 soat)", desc: "Olingan XP ikki barobar", cost: 5, duration_hours: 24, icon: Zap, color: "bg-accent" },
      { kind: "streak_freeze", name: "Streak freeze", desc: "1 kun streakni saqlab qol", cost: 3, uses: 1, icon: Snowflake, color: "bg-info" },
      { kind: "heart_shield", name: "Heart shield (3 soat)", desc: "Yurak yo'qotmaslik kafolati", cost: 5, duration_hours: 3, icon: Shield, color: "bg-destructive" },
    ],
  },
];

const Marketplace = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { entitlements, purchase } = useEntitlements();
  const { setTheme } = useTheme();
  const [selected, setSelected] = useState<Item | null>(null);

  const activeKinds = new Set(entitlements.map((e) => e.kind));

  const confirmBuy = async (): Promise<{ ok: boolean; message?: string }> => {
    if (!selected) return { ok: false, message: "Mahsulot tanlanmagan" };
    const ok = await purchase(selected.kind, selected.cost, selected.duration_hours, selected.uses, selected.meta || {});
    if (!ok) return { ok: false, message: "Sotib olishda xatolik" };
    if (selected.kind === "theme_dark") setTheme("dark");
    return { ok: true, message: `${selected.name} faollashtirildi.` };
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto lg:max-w-4xl pb-24">
      <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="font-display font-black text-lg flex-1">Do'kon</h1>
        <button onClick={() => navigate("/wallet")} className="flex items-center gap-1 bg-accent/10 px-3 py-1.5 rounded-xl">
          <Coins className="w-5 h-5 text-accent" />
          <span className="font-display font-extrabold text-accent">{profile?.gems || 0}</span>
        </button>
      </header>

      <div className="px-4 py-4 space-y-5">
        <div className="bg-gradient-to-br from-accent/20 to-primary/20 rounded-2xl p-4 border-2 border-accent/30">
          <h2 className="font-display font-black text-sm mb-1">Coin qanday topiladi?</h2>
          <ul className="text-xs space-y-1 text-foreground/80 font-semibold">
            <li>• Har 1000 XP uchun <b className="text-accent">2 coin</b></li>
            <li>• Haftani to'liq yopgani uchun <b className="text-accent">+1 coin</b> bonus</li>
            <li>• Do'stlarni taklif qiling — har biri uchun coinlar</li>
          </ul>
          <button onClick={() => navigate("/wallet")} className="mt-2 text-xs font-extrabold text-primary">Tarixni ko'rish →</button>
        </div>

        {ITEMS.map((section) => (
          <div key={section.section}>
            <h2 className="font-display font-black text-sm mb-2 text-foreground">{section.section}</h2>
            <div className="space-y-2">
              {section.items.map((item) => {
                const owned = activeKinds.has(item.kind);
                const Icon = item.icon;
                return (
                  <div key={item.kind} className="bg-card rounded-2xl p-3 border-2 border-border flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl ${item.color} flex items-center justify-center shrink-0`}>
                      <Icon className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-extrabold text-sm truncate">{item.name}</p>
                      <p className="text-xs text-muted-foreground font-semibold truncate">{item.desc}</p>
                    </div>
                    <button onClick={() => !owned && setSelected(item)} disabled={owned}
                      className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1 shrink-0 ${
                        owned ? "bg-primary/20 text-primary" : "btn-3d-green text-primary-foreground"
                      } disabled:opacity-50`}>
                      {owned ? <><Check className="w-3.5 h-3.5" /> Faol</> : <><Coins className="w-3.5 h-3.5" /> {item.cost}</>}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <CoinPurchaseDialog
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name || ""}
        description={selected?.desc}
        cost={selected?.cost || 0}
        currentCoins={profile?.gems || 0}
        onConfirm={confirmBuy}
        confirmLabel="Sotib olish"
      />
    </div>
  );
};

export default Marketplace;
