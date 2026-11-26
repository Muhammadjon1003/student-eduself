import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { toast } from "@/hooks/use-toast";

export type FeatureKey =
  | "test_start"
  | "mock_start"
  | "ai_tutor_day"
  | "topic_generate"
  | "uni_predict"
  | "dark_week"
  | "heart_refill"
  | "battle_start"
  | "game_play"
  | "text_analyze"
  | "slides_generate";

export const FEATURE_COSTS: Record<FeatureKey, number> = {
  test_start: 1,
  mock_start: 5,
  ai_tutor_day: 3,
  topic_generate: 2,
  uni_predict: 10,
  dark_week: 1,
  heart_refill: 1,
  battle_start: 2,
  game_play: 1,
  text_analyze: 2,
  slides_generate: 3,
};

/**
 * Attempts to charge coins for a feature.
 * - Pro users pay 0.
 * - Insufficient balance → returns { ok: false }.
 * Server-side is authoritative (RPC charge_feature).
 */
export function useCoinCharge() {
  const { profile, refreshProfile } = useAuth();
  const { t } = useLanguage();
  const [pending, setPending] = useState(false);

  const charge = useCallback(
    async (feature: FeatureKey, opts?: { silent?: boolean }): Promise<boolean> => {
      setPending(true);
      try {
        const { data, error } = await (supabase as any).rpc("charge_feature", { _feature: feature });
        if (error) {
          toast({ title: t("common.error"), description: error.message, variant: "destructive" });
          return false;
        }
        if (!data?.ok) {
          if (data?.error === "not_enough_coins") {
            toast({
              title: t("coin.not_enough_title"),
              description: t("coin.not_enough_desc", { need: data.needed, have: data.coins }),
              variant: "destructive",
            });
          } else {
            toast({ title: t("common.error"), description: String(data?.error || "unknown"), variant: "destructive" });
          }
          return false;
        }
        await refreshProfile();
        if (!opts?.silent && data.charged > 0) {
          toast({ title: t("coin.spent", { n: data.charged }) });
        } else if (!opts?.silent && data.pro) {
          toast({ title: t("coin.pro_free") });
        }
        return true;
      } finally {
        setPending(false);
      }
    },
    [refreshProfile, t]
  );

  const canAfford = (feature: FeatureKey) => {
    if (profile?.is_pro && profile?.pro_expires_at && new Date(profile.pro_expires_at) > new Date()) return true;
    return (profile?.gems ?? 0) >= FEATURE_COSTS[feature];
  };

  return { charge, canAfford, pending, costs: FEATURE_COSTS };
}
