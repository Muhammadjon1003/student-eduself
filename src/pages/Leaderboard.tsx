import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Trophy, Crown, Medal, Award, Search, X, Loader2, Gem, Flame, Star, Clock, Lock } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

type LbUser = {
  user_id: string;
  display_name: string | null;
  avatar_url?: string | null;
  total_xp: number;
  level: number;
  league?: string;
  streak_days?: number;
  is_pro: boolean;
};

// Strip "@domain" if display_name is just an email
const cleanName = (n: string | null | undefined) => {
  if (!n) return "Foydalanuvchi";
  const at = n.indexOf("@");
  return at > 0 ? n.slice(0, at) : n;
};

const timeAgo = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso).getTime();
  const diff = Date.now() - d;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "hozir";
  if (m < 60) return `${m} daq oldin`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} soat oldin`;
  const days = Math.floor(h / 24);
  return `${days} kun oldin`;
};

const Leaderboard = () => {
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const { data: globalLb } = useQuery({
    queryKey: ["global-lb"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("get_leaderboard", { _limit: 200 });
      if (error) {
        const { data: fb } = await (supabase as any)
          .from("public_profiles")
          .select("user_id, display_name, avatar_url, total_xp, level, league, streak_days, is_pro")
          .order("total_xp", { ascending: false })
          .limit(200);
        return (fb || []) as LbUser[];
      }
      return (data || []) as LbUser[];
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return globalLb || [];
    return (globalLb || []).filter((p) => {
      const raw = (p.display_name || "").toLowerCase();
      const clean = cleanName(p.display_name).toLowerCase();
      return raw.includes(q) || clean.includes(q);
    });
  }, [search, globalLb]);

  const myRank = (globalLb || []).findIndex((p) => p.user_id === user?.id);

  const rankIcon = (i: number) => {
    if (i === 0) return <Crown className="w-5 h-5 text-accent" />;
    if (i === 1) return <Medal className="w-5 h-5 text-muted-foreground" />;
    if (i === 2) return <Award className="w-5 h-5 text-secondary" />;
    return <span className="font-display font-black text-sm w-5 text-center">{i + 1}</span>;
  };

  const openDetail = async (targetId: string) => {
    setDetailUserId(targetId);
    setDetail(null);
    setDetailLoading(true);
    const { data, error } = await (supabase as any).rpc("view_user_details", { _target: targetId });
    setDetailLoading(false);
    if (error) {
      toast({ title: "Xatolik", description: error.message, variant: "destructive" });
      setDetailUserId(null);
      return;
    }
    if (!data?.ok) {
      if (data?.error === "not_enough_coins") {
        toast({
          title: "Coin yetarli emas",
          description: `Kerak: ${data.needed} coin, sizda: ${data.coins} coin.`,
          variant: "destructive",
        });
      } else {
        toast({ title: "Xatolik", description: data?.error || "Ma'lumot olinmadi", variant: "destructive" });
      }
      setDetailUserId(null);
      return;
    }
    setDetail(data);
    await refreshProfile();
    qc.invalidateQueries({ queryKey: ["global-lb"] });
  };

  const closeDetail = () => { setDetailUserId(null); setDetail(null); };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 flex-1">
            <Trophy className="w-5 h-5 text-accent" />
            <h1 className="font-display font-black text-lg">Reyting jadvali</h1>
          </div>
        </header>

        <main className="px-4 py-6">
          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ism yoki email bo'yicha qidirish..."
              className="w-full h-11 pl-10 pr-10 rounded-2xl border-2 border-border bg-card font-semibold text-sm focus:border-primary focus:outline-none"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-muted">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>

          {myRank >= 0 && !search && (
            <div className="mb-4 bg-primary/10 border-2 border-primary/30 rounded-2xl p-3 text-center">
              <p className="text-xs font-bold text-muted-foreground">Sizning o'rningiz</p>
              <p className="font-display font-black text-2xl text-primary">#{myRank + 1}</p>
            </div>
          )}

          <div className="space-y-2">
            {filtered.length === 0 && (
              <div className="text-center py-8 text-sm font-bold text-muted-foreground">Foydalanuvchi topilmadi</div>
            )}
            {filtered.map((p) => {
              const originalIdx = (globalLb || []).findIndex((x) => x.user_id === p.user_id);
              return (
                <button
                  key={p.user_id}
                  onClick={() => openDetail(p.user_id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all hover:shadow-card ${p.user_id === user?.id ? "bg-primary/10 border-primary/40" : p.is_pro ? "bg-accent/5 border-accent/30" : "bg-card border-border"}`}
                >
                  <div className="w-7 flex justify-center">{rankIcon(originalIdx)}</div>
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-primary-foreground font-display font-black overflow-hidden">
                      {p.avatar_url ? (
                        <img src={p.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        cleanName(p.display_name)[0].toUpperCase()
                      )}
                    </div>
                    {p.is_pro && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-accent flex items-center justify-center border-2 border-card">
                        <Crown className="w-2.5 h-2.5 text-accent-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-black text-sm truncate inline-flex items-center gap-1">
                      {cleanName(p.display_name)}
                      {p.is_pro && <span className="text-[9px] font-black bg-accent text-accent-foreground rounded-md px-1.5 py-0.5">PRO</span>}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-bold">Lv.{p.level} • 🔥 {p.streak_days ?? 0}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display font-black text-sm text-primary">{p.total_xp}</p>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">XP</p>
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      </div>

      {/* Detail modal */}
      {detailUserId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4" onClick={closeDetail}>
          <div className="bg-card rounded-3xl border-2 border-border shadow-elevated w-full max-w-md max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-card border-b-2 border-border px-4 py-3 flex items-center justify-between">
              <h2 className="font-display font-black text-base flex items-center gap-2">
                <Lock className="w-4 h-4 text-secondary" /> Foydalanuvchi profili
              </h2>
              <button onClick={closeDetail} className="p-2 rounded-xl hover:bg-muted"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4">
              {detailLoading && (
                <div className="py-10 text-center">
                  <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-2" />
                  <p className="text-xs font-bold text-muted-foreground">Ma'lumot yuklanmoqda... (5 coin)</p>
                </div>
              )}
              {detail?.profile && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-full overflow-hidden bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-primary-foreground font-black text-2xl">
                      {detail.profile.avatar_url ? (
                        <img src={detail.profile.avatar_url} className="w-full h-full object-cover" />
                      ) : cleanName(detail.profile.display_name)[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-black text-lg inline-flex items-center gap-1.5">
                        {cleanName(detail.profile.display_name)}
                        {detail.profile.is_pro && <Crown className="w-4 h-4 text-accent fill-accent" />}
                      </p>
                      <p className="text-xs font-semibold text-muted-foreground">{detail.profile.bio || "Bio yo'q"}</p>
                      <p className="text-[10px] font-bold text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Oxirgi faollik: {timeAgo(detail.profile.updated_at)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <div className="bg-muted/40 rounded-xl p-2 text-center">
                      <Star className="w-4 h-4 text-accent mx-auto" />
                      <p className="font-display font-black text-sm">{detail.profile.total_xp}</p>
                      <p className="text-[9px] font-bold text-muted-foreground uppercase">XP</p>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-2 text-center">
                      <Gem className="w-4 h-4 text-info mx-auto" />
                      <p className="font-display font-black text-sm">{detail.profile.gems}</p>
                      <p className="text-[9px] font-bold text-muted-foreground uppercase">Coin</p>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-2 text-center">
                      <Flame className="w-4 h-4 text-accent mx-auto" />
                      <p className="font-display font-black text-sm">{detail.profile.streak_days}</p>
                      <p className="text-[9px] font-bold text-muted-foreground uppercase">Streak</p>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-2 text-center">
                      <Trophy className="w-4 h-4 text-secondary mx-auto" />
                      <p className="font-display font-black text-sm">Lv.{detail.profile.level}</p>
                      <p className="text-[9px] font-bold text-muted-foreground uppercase">Level</p>
                    </div>
                  </div>

                  <div className="rounded-xl border-2 border-border p-3">
                    <p className="text-xs font-black uppercase text-muted-foreground mb-1">Status</p>
                    <p className="text-sm font-bold">
                      {detail.profile.is_pro ? (
                        <span className="text-accent">👑 Pro obunachi</span>
                      ) : (
                        <span className="text-muted-foreground">Oddiy foydalanuvchi</span>
                      )}
                    </p>
                    <p className="text-[11px] font-semibold text-muted-foreground mt-0.5">
                      Liga: {detail.profile.league || "Bronze"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-black uppercase text-muted-foreground mb-2">Oxirgi faoliyat</p>
                    {(detail.activities?.length ?? 0) === 0 ? (
                      <p className="text-xs font-semibold text-muted-foreground">Hozircha yo'q</p>
                    ) : (
                      <div className="space-y-1.5">
                        {detail.activities.map((a: any, i: number) => (
                          <div key={i} className="flex items-center justify-between bg-muted/40 rounded-xl p-2">
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">📝 {a.title}</p>
                              <p className="text-[10px] font-semibold text-muted-foreground">{timeAgo(a.created_at)}</p>
                            </div>
                            <span className="font-display font-black text-xs text-primary">{Number(a.score).toFixed(0)}%</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
