import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Edit2, Save, LogOut, Flame, Gem, Heart, Trophy, Star, Target, Crown, Languages, ImageIcon } from "lucide-react";
import ProBanner from "@/components/ProBanner";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useLanguage, Lang } from "@/contexts/LanguageContext";
import AvatarPicker from "@/components/AvatarPicker";

const Profile = () => {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.display_name || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const { lang, setLang, t } = useLanguage();

  const handleAvatarChange = async (url: string) => {
    if (!user) return;
    const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("user_id", user.id);
    if (error) {
      toast({ title: "Xatolik", description: error.message, variant: "destructive" });
    } else {
      await refreshProfile();
      toast({ title: "Avatar yangilandi ✅" });
    }
  };

  const { data: testStats } = useQuery({
    queryKey: ["test-stats", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("test_sessions")
        .select("score, correct_answers, total_questions")
        .eq("user_id", user!.id);
      const total = data?.length || 0;
      const avgScore = total > 0 ? data!.reduce((s, t) => s + Number(t.score), 0) / total : 0;
      const totalCorrect = data?.reduce((s, t) => s + t.correct_answers, 0) || 0;
      const totalQuestions = data?.reduce((s, t) => s + t.total_questions, 0) || 0;
      return { total, avgScore, totalCorrect, totalQuestions };
    },
    enabled: !!user,
  });

  const { data: gameStats } = useQuery({
    queryKey: ["game-stats", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("game_scores")
        .select("score, game_type")
        .eq("user_id", user!.id);
      return { total: data?.length || 0, bestScore: Math.max(0, ...(data?.map(g => g.score) || [])) };
    },
    enabled: !!user,
  });

  const handleSave = async () => {
    if (!user) return;
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName, bio })
      .eq("user_id", user.id);
    if (error) {
      toast({ title: "Xatolik", description: error.message, variant: "destructive" });
    } else {
      await refreshProfile();
      setEditing(false);
      toast({ title: "Saqlandi! ✅" });
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

  const stats = [
    { icon: Flame, label: t("common.streak"), value: `${profile?.streak_days || 0} ${t("common.days")}`, color: "text-accent" },
    { icon: Star, label: t("common.xp"), value: profile?.xp || 0, color: "text-accent" },
    { icon: Gem, label: t("common.coins"), value: profile?.gems || 0, color: "text-info" },
    { icon: Heart, label: t("common.hearts"), value: `${profile?.hearts || 0}/5`, color: "text-destructive" },
    { icon: Trophy, label: "Liga", value: profile?.league || "Bronze", color: "text-secondary" },
    { icon: Target, label: t("common.level"), value: `Lv.${profile?.level || 1}`, color: "text-primary" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center justify-between">
          <button onClick={() => navigate("/")} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="font-display font-black text-lg text-foreground">{t("profile.settings")}</h1>
          <button onClick={() => editing ? handleSave() : setEditing(true)} className="p-2 rounded-xl hover:bg-muted/60">
            {editing ? <Save className="w-5 h-5 text-primary" /> : <Edit2 className="w-5 h-5 text-muted-foreground" />}
          </button>
        </header>

        <main className="px-4 py-6 space-y-6">
          {/* Avatar + Name */}
          <div className="flex flex-col items-center">
            <div className="relative mb-3">
              <button
                type="button"
                onClick={() => setShowAvatarPicker((v) => !v)}
                className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-elevated overflow-hidden border-2 border-primary/40"
              >
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-4xl font-display font-black text-primary-foreground">
                    {(profile?.display_name || "U")[0].toUpperCase()}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowAvatarPicker((v) => !v)}
                title="Avatarni o'zgartirish"
                className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-primary flex items-center justify-center shadow-[0_3px_0_0_hsl(145_63%_38%)] border-2 border-card"
              >
                <ImageIcon className="w-4 h-4 text-primary-foreground" />
              </button>
              {profile?.is_pro && (
                <div className="absolute -top-1 -right-1 w-9 h-9 rounded-full bg-accent flex items-center justify-center shadow-[0_3px_0_0_hsl(45_100%_38%)] border-2 border-card">
                  <Crown className="w-5 h-5 text-accent-foreground" />
                </div>
              )}
            </div>
            {showAvatarPicker && (
              <div className="w-full max-w-sm p-3 rounded-2xl border-2 border-border bg-card mb-3">
                <AvatarPicker value={profile?.avatar_url || null} onChange={handleAvatarChange} compact isPro={!!profile?.is_pro} />
              </div>
            )}
            {editing ? (
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="text-center font-display font-black text-xl bg-background border-2 border-border rounded-2xl px-4 py-2 focus:border-primary focus:outline-none"
              />
            ) : (
              <h2 className="font-display font-black text-xl text-foreground inline-flex items-center gap-1.5">
                {profile?.display_name}
                {profile?.is_pro && <Crown className="w-4 h-4 text-accent fill-accent" />}
              </h2>
            )}
            {editing ? (
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Bio yozing..."
                className="mt-2 w-full max-w-xs text-center text-sm bg-background border-2 border-border rounded-2xl px-4 py-2 focus:border-primary focus:outline-none resize-none"
                rows={2}
              />
            ) : (
              <p className="text-sm text-muted-foreground font-semibold mt-1">{profile?.bio || "Bio qo'shilmagan"}</p>
            )}
            <p className="text-xs text-muted-foreground mt-1">{user?.email}</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-3">
            {stats.map((s, i) => (
              <div key={i} className="bg-card rounded-2xl border-2 border-border p-3 text-center shadow-card">
                <s.icon className={`w-5 h-5 ${s.color} mx-auto mb-1`} />
                <div className="font-display font-black text-lg text-foreground">{s.value}</div>
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Super EduSelf */}
          <ProBanner />

          {/* Test Statistics */}
          <div className="bg-card rounded-2xl border-2 border-border p-4 shadow-card">
            <h3 className="font-display font-black text-sm text-foreground mb-3">📊 Test statistikasi</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-background rounded-xl p-3">
                <div className="font-display font-black text-lg text-primary">{testStats?.total || 0}</div>
                <div className="text-xs font-bold text-muted-foreground">Jami testlar</div>
              </div>
              <div className="bg-background rounded-xl p-3">
                <div className="font-display font-black text-lg text-accent">{testStats?.avgScore?.toFixed(0) || 0}%</div>
                <div className="text-xs font-bold text-muted-foreground">O'rtacha ball</div>
              </div>
              <div className="bg-background rounded-xl p-3">
                <div className="font-display font-black text-lg text-primary">{testStats?.totalCorrect || 0}</div>
                <div className="text-xs font-bold text-muted-foreground">To'g'ri javoblar</div>
              </div>
              <div className="bg-background rounded-xl p-3">
                <div className="font-display font-black text-lg text-info">{gameStats?.total || 0}</div>
                <div className="text-xs font-bold text-muted-foreground">O'yin o'ynalgan</div>
              </div>
            </div>
          </div>

          {/* Language selector */}
          <div className="bg-card rounded-2xl border-2 border-border p-4 shadow-card">
            <div className="flex items-center gap-2 mb-3">
              <Languages className="w-5 h-5 text-primary" />
              <div className="flex-1">
                <h3 className="font-display font-black text-sm text-foreground">{t("profile.language")}</h3>
                <p className="text-[11px] font-semibold text-muted-foreground">{t("profile.language_desc")}</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["uz","ru","en"] as Lang[]).map((code) => (
                <button key={code} onClick={() => setLang(code)}
                  className={`h-11 rounded-xl border-2 font-display font-black text-xs transition-all ${lang === code ? "bg-primary text-primary-foreground border-primary shadow-[0_3px_0_0_hsl(145_63%_38%)]" : "bg-background border-border text-foreground hover:bg-muted/60"}`}>
                  {code === "uz" ? "🇺🇿 O'zbek" : code === "ru" ? "🇷🇺 Русский" : "🇬🇧 English"}
                </button>
              ))}
            </div>
          </div>


          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 h-12 btn-3d-red rounded-2xl font-display font-black text-sm"
          >
            <LogOut className="w-5 h-5" />
            {t("profile.signout")}
          </button>
        </main>
      </div>
    </div>
  );
};

export default Profile;
