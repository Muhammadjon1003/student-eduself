import { ArrowLeft, Crown, Check, Gift, Copy, Sparkles, Heart, Moon, Eye, Infinity as InfinityIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const BASE_PRICE = 49000;
const MONTHS = [
  { m: 1, label: "1 oy" },
  { m: 3, label: "3 oy", badge: "Mashhur" },
  { m: 12, label: "12 oy", badge: "Eng tejamli" },
];

const FEATURES = [
  { icon: Check, text: "Barcha pulli funksiyalar bepul (test, mock, AI Tutor, uni, matn, slaydlar)" },
  { icon: Sparkles, text: "2x XP — har bir mashqda ikki barobar tajriba" },
  { icon: Gift, text: "Har kuni +5 coin bonus" },
  { icon: Heart, text: "Cheksiz yuraklar" },
  { icon: Moon, text: "Qora tema cheksiz" },
  { icon: InfinityIcon, text: "Reklamasiz toza tajriba" },
];

const Pro = () => {
  const navigate = useNavigate();
  const { profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [months, setMonths] = useState(3);
  const [loading, setLoading] = useState(false);

  const refs = profile?.referrals_count || 0;
  const discount = Math.min(70, refs * 10);
  const totalBase = BASE_PRICE * months;
  const finalPrice = Math.round((totalBase * (100 - discount)) / 100);

  const isProActive = profile?.is_pro && profile?.pro_expires_at && new Date(profile.pro_expires_at) > new Date();

  const copyReferral = () => {
    if (!profile?.referral_code) return;
    const url = `${window.location.origin}/auth?ref=${profile.referral_code}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Havola nusxalandi!", description: "Do'stlaringizga ulashing va chegirma oling" });
  };

  // Dev activation removed — Pro is enabled only via Click.uz payment webhook.


  // Click.uz payment redirect. IDs are read from Lovable Cloud secrets via edge function.
  const payWithClick = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("click-checkout", {
      body: { months, amount: finalPrice, return_url: `${window.location.origin}/pro?paid=1` },
    });
    setLoading(false);
    if (error || !data?.url) {
      toast({
        title: "Click.uz xatoligi",
        description: (data as any)?.error === "click_not_configured"
          ? "Click.uz merchant/service ID sozlanmagan. Loyihaga qo'shing."
          : "To'lov havolasini yaratib bo'lmadi.",
        variant: "destructive",
      });
      return;
    }
    window.location.href = data.url;
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto lg:max-w-2xl pb-32">
      <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="font-display font-black text-lg flex-1">Super EduSelf</h1>
      </header>

      <div className="p-4 space-y-4">
        <div className="bg-gradient-to-br from-secondary via-primary to-accent rounded-3xl p-6 text-primary-foreground shadow-elevated text-center">
          <div className="w-20 h-20 rounded-full bg-primary-foreground/20 flex items-center justify-center mx-auto mb-3 backdrop-blur">
            <Crown className="w-10 h-10" />
          </div>
          <h2 className="font-display font-black text-2xl mb-1">SUPER EduSelf</h2>
          <p className="text-sm font-semibold opacity-95">Hammasi cheksiz. Hech qanday cheklov yo'q.</p>
          {isProActive && (
            <div className="mt-3 inline-flex items-center gap-2 bg-primary-foreground/20 px-4 py-2 rounded-2xl backdrop-blur">
              <Check className="w-5 h-5" />
              <span className="font-display font-extrabold text-sm">
                Faol — {new Date(profile!.pro_expires_at!).toLocaleDateString("uz-UZ")} gacha
              </span>
            </div>
          )}
        </div>

        <div className="bg-card rounded-2xl border-2 border-border p-4 space-y-2">
          <h3 className="font-display font-black text-sm mb-2">Pro nima beradi</h3>
          {FEATURES.map((f) => (
            <div key={f.text} className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <f.icon className="w-4 h-4 text-primary" />
              </div>
              <p className="text-sm font-semibold text-foreground flex-1">{f.text}</p>
              <Check className="w-4 h-4 text-primary" />
            </div>
          ))}
        </div>

        {!isProActive && (
          <>
            <div>
              <h3 className="font-display font-black text-sm mb-2 px-1">Muddatni tanlang</h3>
              <div className="grid grid-cols-3 gap-2">
                {MONTHS.map((opt) => {
                  const selected = months === opt.m;
                  const price = Math.round((BASE_PRICE * opt.m * (100 - discount)) / 100);
                  return (
                    <button key={opt.m} onClick={() => setMonths(opt.m)}
                      className={`relative rounded-2xl p-3 text-center border-2 transition-all ${
                        selected ? "border-primary bg-primary/10 shadow-[0_3px_0_0_hsl(145_63%_38%)]" : "border-border bg-card"
                      }`}>
                      {opt.badge && (
                        <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground text-[9px] font-black px-2 py-0.5 rounded-full whitespace-nowrap">
                          {opt.badge}
                        </span>
                      )}
                      <p className="font-display font-black text-base">{opt.label}</p>
                      <p className="text-[11px] font-bold text-muted-foreground mt-1">{Math.round(price / opt.m / 1000)}k/oy</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-gradient-to-br from-accent/15 to-primary/10 rounded-2xl p-4 border-2 border-accent/30 text-center">
              <p className="text-xs font-bold text-muted-foreground">Jami to'lov</p>
              {discount > 0 && (
                <p className="text-sm line-through text-muted-foreground">{totalBase.toLocaleString()} so'm</p>
              )}
              <p className="font-display font-black text-3xl text-foreground mt-1">
                {finalPrice.toLocaleString()} <span className="text-base">so'm</span>
              </p>
              {discount > 0 && (
                <div className="mt-2 inline-block px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-black">
                  −{discount}% chegirma
                </div>
              )}
            </div>

            <div className="bg-muted/40 rounded-2xl p-4 border-2 border-dashed border-border">
              <div className="flex items-center gap-2 mb-2">
                <Gift className="w-5 h-5 text-secondary" />
                <h3 className="font-display font-black text-sm">Do'stlarni taklif qiling</h3>
              </div>
              <p className="text-xs font-semibold text-muted-foreground mb-3">
                Har taklif uchun <b className="text-primary">10% chegirma</b> (max 70%). Sizda <b>{refs}</b> taklif → <b className="text-primary">{discount}%</b>.
              </p>
              {profile?.referral_code && (
                <button onClick={copyReferral}
                  className="w-full flex items-center justify-between gap-2 bg-card rounded-xl p-3 border-2 border-border hover:border-primary/40">
                  <span className="font-mono font-black text-sm">{profile.referral_code}</span>
                  <Copy className="w-4 h-4 text-muted-foreground" />
                </button>
              )}
            </div>

            <button onClick={payWithClick}
              className="w-full btn-3d-green text-primary-foreground h-14 rounded-2xl font-display font-black text-base">
              Click.uz orqali {finalPrice.toLocaleString()} so'm to'lash
            </button>
            <p className="text-[10px] text-center text-muted-foreground font-semibold">
              To'lov Click.uz orqali xavfsiz amalga oshadi. Pro webhook orqali avtomatik yoqiladi.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default Pro;
