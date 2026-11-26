import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { ArrowLeft, MapPin, TrendingUp, GraduationCap, Building2, School, Briefcase, Globe2, BookOpen, Eye, Coins, Lock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useEntitlements } from "@/hooks/useEntitlements";
import { toast } from "@/hooks/use-toast";

type Category = "all" | "university" | "college" | "lyceum" | "vocational" | "foreign";

const CATEGORIES: { id: Category; name: string; icon: any; color: string }[] = [
  { id: "all", name: "Hammasi", icon: BookOpen, color: "bg-primary" },
  { id: "university", name: "OTM", icon: GraduationCap, color: "bg-[#1e3a5f]" },
  { id: "college", name: "Kollej", icon: Building2, color: "bg-[#1a7a4a]" },
  { id: "lyceum", name: "Litsey", icon: School, color: "bg-[#7b2cbf]" },
  { id: "vocational", name: "Texnikum", icon: Briefcase, color: "bg-[#c0392b]" },
  { id: "foreign", name: "Xorij OTM", icon: Globe2, color: "bg-[#f39c12]" },
];

// Curated supplemental institutions until DB has full data
const SUPPLEMENTAL: Record<Exclude<Category, "all" | "university">, Array<{ name: string; description: string; location: string; min_score: number }>> = {
  college: [
    { name: "Toshkent Tibbiyot Kolleji", description: "Hamshira, farmatsevt yo'nalishlari", location: "Toshkent", min_score: 110 },
    { name: "Toshkent IT Kolleji", description: "Dasturlash, kompyuter tarmoqlari", location: "Toshkent", min_score: 105 },
    { name: "Buxoro Pedagogika Kolleji", description: "Boshlang'ich ta'lim o'qituvchisi", location: "Buxoro", min_score: 95 },
    { name: "Samarqand Iqtisodiyot Kolleji", description: "Bank ishi, buxgalteriya", location: "Samarqand", min_score: 100 },
  ],
  lyceum: [
    { name: "Prezident Maktabi (Toshkent)", description: "IB dasturi, ingliz tilida ta'lim", location: "Toshkent", min_score: 170 },
    { name: "UzSWLU akademik litseyi", description: "Til va xalqaro munosabatlar", location: "Toshkent", min_score: 150 },
    { name: "TATU akademik litseyi", description: "IT va matematika ixtisoslashgan", location: "Toshkent", min_score: 155 },
    { name: "Nukus Davlat litseyi", description: "Tabiiy fanlar yo'nalishi", location: "Nukus", min_score: 130 },
  ],
  vocational: [
    { name: "Toshkent Texnikum", description: "Texnik yo'nalishlar, mexanika", location: "Toshkent", min_score: 80 },
    { name: "Samarqand Qishloq xo'jaligi texnikumi", description: "Agronomiya, fermerlik", location: "Samarqand", min_score: 75 },
    { name: "Andijon Avto-texnik texnikum", description: "Avtomobil ta'mirlash", location: "Andijon", min_score: 70 },
    { name: "Farg'ona To'qimachilik texnikumi", description: "Tikuvchilik, dizayn", location: "Farg'ona", min_score: 78 },
  ],
  foreign: [
    { name: "Nazarbayev University", description: "Qozog'iston, ingliz tilida", location: "Astana, KZ", min_score: 175 },
    { name: "Bilkent University", description: "Turkiya, to'liq stipendiya", location: "Anqara, TR", min_score: 165 },
    { name: "MGIMO", description: "Rossiya, xalqaro munosabatlar", location: "Moskva, RU", min_score: 170 },
    { name: "Inha University Tashkent", description: "Janubiy Koreya filiali", location: "Toshkent", min_score: 145 },
    { name: "Webster University Tashkent", description: "AQSh akkreditatsiyasi", location: "Toshkent", min_score: 150 },
  ],
};

const Universities = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { purchase, consume, hasActive } = useEntitlements();
  const [category, setCategory] = useState<Category>("all");
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const isPro = !!profile?.is_pro;

  const revealOne = async (id: string) => {
    if (revealed.has(id)) return;
    if (isPro) { setRevealed((s) => new Set(s).add(id)); return; }
    // Try consume an existing entitlement first
    const ok = await consume("uni_prediction");
    if (ok) { setRevealed((s) => new Set(s).add(id)); return; }
    // Otherwise prompt purchase
    if ((profile?.gems || 0) < 10) {
      toast({ title: "Coin yetarli emas", description: "10 coin kerak (yoki Pro obuna)", variant: "destructive" });
      navigate("/marketplace");
      return;
    }
    const bought = await purchase("uni_prediction", 10, undefined, 1);
    if (bought) {
      await consume("uni_prediction");
      setRevealed((s) => new Set(s).add(id));
    }
  };


  const { data: universities } = useQuery({
    queryKey: ["universities"],
    queryFn: async () => {
      const { data } = await supabase.from("universities").select("*").eq("is_active", true).order("min_score", { ascending: false });
      return data || [];
    },
  });

  const { data: avgScore } = useQuery({
    queryKey: ["avg-score", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("test_sessions").select("score").eq("user_id", user!.id);
      if (!data?.length) return 0;
      return data.reduce((s, t) => s + Number(t.score), 0) / data.length;
    },
    enabled: !!user,
  });

  const getChance = (minScore: number) => {
    if (!avgScore) return 0;
    const ratio = (avgScore / 100) * 200;
    if (ratio >= minScore) return Math.min(95, Math.round((ratio / minScore) * 80));
    return Math.max(5, Math.round((ratio / minScore) * 50));
  };

  const dbItems = (universities || []).map((u) => ({
    id: u.id, name: u.name, description: u.description || "", location: u.location || "", min_score: Number(u.min_score), kind: "university" as Category,
  }));

  const supplementalItems = (["college", "lyceum", "vocational", "foreign"] as const).flatMap((k) =>
    SUPPLEMENTAL[k].map((it, i) => ({ id: `${k}-${i}`, ...it, kind: k as Category })),
  );

  const allItems = [...dbItems, ...supplementalItems];
  const visible = category === "all" ? allItems : allItems.filter((i) => i.kind === category);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto pb-24">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate("/")} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display font-black text-lg">🏫 Muassasalar</h1>
        </header>

        <main className="px-4 py-4 space-y-4">
          {user && (
            <div className="bg-gradient-to-r from-primary to-secondary rounded-3xl p-5 text-primary-foreground shadow-elevated">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-8 h-8" />
                <div>
                  <p className="text-sm opacity-90 font-semibold">Sizning o'rtacha balingiz</p>
                  <p className="font-display font-black text-3xl">{avgScore?.toFixed(0) || 0}%</p>
                </div>
              </div>
              <p className="text-xs opacity-80 mt-2 font-semibold">Ko'proq mock ishlang — bashorat aniqligi oshadi!</p>
            </div>
          )}

          {/* Category chips */}
          <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              const active = category === c.id;
              return (
                <button key={c.id} onClick={() => setCategory(c.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl border-2 whitespace-nowrap font-display font-black text-xs transition-all ${active ? `${c.color} text-white border-transparent shadow-elevated` : "bg-card border-border text-foreground"}`}>
                  <Icon className="w-4 h-4" /> {c.name}
                </button>
              );
            })}
          </div>

          {visible.length === 0 && (
            <div className="bg-card rounded-2xl border-2 border-border p-8 text-center">
              <p className="font-display font-black text-sm text-muted-foreground">Hozircha bo'sh</p>
            </div>
          )}

          {visible.map((uni) => {
            const chance = getChance(uni.min_score);
            const chanceColor = chance >= 70 ? "text-primary" : chance >= 40 ? "text-accent" : "text-destructive";
            const meta = CATEGORIES.find((c) => c.id === uni.kind);
            const Icon = meta?.icon || GraduationCap;

            return (
              <div key={uni.id} className="bg-card rounded-2xl border-2 border-border p-4 shadow-card">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-lg ${meta?.color || "bg-primary"} flex items-center justify-center flex-shrink-0`}>
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                      <h3 className="font-display font-black text-sm text-foreground truncate">{uni.name}</h3>
                    </div>
                    {uni.description && <p className="text-xs text-muted-foreground font-semibold mt-1">{uni.description}</p>}
                    {uni.location && (
                      <div className="flex items-center gap-1 mt-2">
                        <MapPin className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground font-semibold">{uni.location}</span>
                      </div>
                    )}
                  </div>
                  {user && (
                    <div className="text-right ml-3 flex-shrink-0">
                      {revealed.has(uni.id) || isPro ? (
                        <>
                          <div className={`font-display font-black text-2xl ${chanceColor}`}>{chance}%</div>
                          <div className="text-[10px] font-bold text-muted-foreground uppercase">Imkoniyat</div>
                        </>
                      ) : (
                        <button onClick={() => revealOne(uni.id)}
                          className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl btn-3d-gold text-accent-foreground">
                          <div className="flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            <span className="font-display font-black text-xs">10</span>
                            <Coins className="w-3 h-3" />
                          </div>
                          <span className="text-[9px] font-bold uppercase">Ko'rish</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground">Min. ball: {uni.min_score.toFixed(0)}</span>
                  {(revealed.has(uni.id) || isPro) && (
                    <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${chance >= 70 ? "bg-primary" : chance >= 40 ? "bg-accent" : "bg-destructive"}`} style={{ width: `${chance}%` }} />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </main>
      </div>
    </div>
  );
};

export default Universities;
