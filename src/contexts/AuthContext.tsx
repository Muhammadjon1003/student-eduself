import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  level: number;
  xp: number;
  total_xp: number;
  gems: number;
  hearts: number;
  streak_days: number;
  last_streak_date: string | null;
  last_heart_lost_at: string | null;
  league: string;
  referral_code: string | null;
  referred_by: string | null;
  referrals_count: number;
  is_pro: boolean;
  pro_expires_at: string | null;
  coins_xp_milestones_claimed?: number;
  last_weekly_bonus_at?: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  loseHeart: () => Promise<Profile | null>;
  awardXP: (xp: number) => Promise<Profile | null>;
  refillHeartsWithGems: () => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType>({
  user: null, session: null, profile: null, loading: true,
  signOut: async () => {}, refreshProfile: async () => {},
  loseHeart: async () => null, awardXP: async () => null,
  refillHeartsWithGems: async () => ({ success: false }),
});

export const useAuth = () => useContext(AuthContext);

const getInitialLocalBackup = (): { user: User; profile: Profile; session?: Session } | null => {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem("eduself_backup_session") : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.user) return parsed;
    }
  } catch {}
  return null;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const initialBackup = getInitialLocalBackup();
  const [user, setUser] = useState<User | null>(() => initialBackup?.user || null);
  const [session, setSession] = useState<Session | null>(() => initialBackup?.session || null);
  const [profile, setProfile] = useState<Profile | null>(() => initialBackup?.profile || null);
  const [loading, setLoading] = useState<boolean>(() => !initialBackup);

  // Zaxira / Mahalliy sessiyani o'qish yordamchisi
  const getLocalBackup = useCallback((): { user: User; profile: Profile; session?: Session } | null => {
    return getInitialLocalBackup();
  }, []);

  const fetchProfile = useCallback(async (userId: string) => {
    try {
      // Regenerate hearts first
      await supabase.rpc("regenerate_hearts").catch(() => {});
      const { data } = await supabase.from("profiles").select("*").eq("user_id", userId).single();
      if (data) {
        setProfile(data as Profile);
        return;
      }
    } catch {}

    const backup = getLocalBackup();
    if (backup?.profile) {
      setProfile(backup.profile);
    }
  }, [getLocalBackup]);

  const refreshProfile = useCallback(async () => {
    if (user) await fetchProfile(user.id);
  }, [user, fetchProfile]);

  const loseHeart = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc("lose_heart");
      if (!error && data) {
        const p = data as unknown as Profile;
        setProfile(p);
        return p;
      }
    } catch {}

    let updated: Profile | null = null;
    setProfile((prev) => {
      if (!prev) return null;
      updated = {
        ...prev,
        hearts: Math.max(0, (prev.hearts ?? 5) - 1),
        last_heart_lost_at: new Date().toISOString(),
      };
      const backup = getLocalBackup();
      if (backup) {
        backup.profile = updated;
        localStorage.setItem("eduself_backup_session", JSON.stringify(backup));
      }
      return updated;
    });
    return updated;
  }, [getLocalBackup]);

  const awardXP = useCallback(async (xp: number) => {
    try {
      const { data, error } = await supabase.rpc("award_xp", { _xp: xp });
      if (!error && data) {
        const p = data as unknown as Profile;
        setProfile(p);
        return p;
      }
    } catch {}

    let updated: Profile | null = null;
    setProfile((prev) => {
      if (!prev) return null;
      updated = {
        ...prev,
        xp: (prev.xp || 0) + xp,
        total_xp: (prev.total_xp || 0) + xp,
      };
      const backup = getLocalBackup();
      if (backup) {
        backup.profile = updated;
        localStorage.setItem("eduself_backup_session", JSON.stringify(backup));
      }
      return updated;
    });
    return updated;
  }, [getLocalBackup]);

  const refillHeartsWithGems = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc("refill_hearts_with_gems");
      if (!error && data) {
        const p = data as unknown as Profile;
        setProfile(p);
        return { success: true };
      }
    } catch {}

    let success = false;
    setProfile((prev) => {
      if (!prev || (prev.gems || 0) < 50) return prev;
      success = true;
      const updated = { ...prev, hearts: 5, gems: prev.gems - 50 };
      const backup = getLocalBackup();
      if (backup) {
        backup.profile = updated;
        localStorage.setItem("eduself_backup_session", JSON.stringify(backup));
      }
      return updated;
    });
    return { success };
  }, [getLocalBackup]);

  const syncAuthState = useCallback(() => {
    // 1. Zaxira sessiyani DARHOL sinxron tarzda o'qiymiz va o'rnatamiz (ProtectedRoute uzilib qolmasligi uchun)
    const backup = getLocalBackup();
    if (backup?.user) {
      setUser(backup.user);
      setSession(backup.session ?? null);
      setProfile(backup.profile ?? null);
      setLoading(false);
    }

    // 2. Supabase dan sessiyani asinxron tekshiramiz
    supabase.auth.getSession().then(({ data: { session: activeSession } }) => {
      if (activeSession?.user) {
        setSession(activeSession);
        setUser(activeSession.user);
        fetchProfile(activeSession.user.id);
        setLoading(false);
      } else if (!backup?.user) {
        setUser(null);
        setSession(null);
        setProfile(null);
        setLoading(false);
      }
    }).catch(() => {
      setLoading(false);
    });
  }, [fetchProfile, getLocalBackup]);

  useEffect(() => {
    syncAuthState();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setSession(session);
        setUser(session.user);
        setTimeout(() => {
          fetchProfile(session.user.id);
          const pending = sessionStorage.getItem("pending-referral");
          if (pending) {
            supabase.rpc("apply_referral", { _code: pending }).then(() => {
              sessionStorage.removeItem("pending-referral");
              fetchProfile(session.user.id);
            });
          }
        }, 0);
        setLoading(false);
      } else {
        const backup = getLocalBackup();
        if (backup?.user) {
          setUser(backup.user);
          setSession(backup.session ?? null);
          setProfile(backup.profile ?? null);
        } else {
          setUser(null);
          setSession(null);
          setProfile(null);
        }
        setLoading(false);
      }
    });

    const handleCustomAuthChange = () => {
      syncAuthState();
    };
    window.addEventListener("eduself-auth-change", handleCustomAuthChange);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("eduself-auth-change", handleCustomAuthChange);
    };
  }, [fetchProfile, getLocalBackup, syncAuthState]);

  const signOut = async () => {
    try {
      localStorage.removeItem("eduself_backup_session");
      await supabase.auth.signOut().catch(() => {});
    } finally {
      setUser(null);
      setSession(null);
      setProfile(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, signOut, refreshProfile, loseHeart, awardXP, refillHeartsWithGems }}>
      {children}
    </AuthContext.Provider>
  );
};
