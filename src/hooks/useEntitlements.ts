import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

export type Entitlement = {
  id: string;
  kind: string;
  expires_at: string | null;
  uses_left: number | null;
  metadata: Record<string, any>;
};

export const useEntitlements = () => {
  const { user, profile, refreshProfile } = useAuth();
  const qc = useQueryClient();

  const { data: entitlements = [], refetch } = useQuery({
    queryKey: ["entitlements", user?.id],
    queryFn: async () => {
      const { data } = await (supabase as any).rpc("get_active_entitlements");
      return (data || []) as Entitlement[];
    },
    enabled: !!user,
  });

  const hasActive = (kind: string) => {
    if (profile?.is_pro) return true;
    return entitlements.some((e) => e.kind === kind && (!e.expires_at || new Date(e.expires_at) > new Date()) && (e.uses_left === null || e.uses_left > 0));
  };

  const usesLeft = (kind: string) => {
    const list = entitlements.filter((e) => e.kind === kind && e.uses_left != null);
    return list.reduce((s, e) => s + (e.uses_left || 0), 0);
  };

  const purchase = async (kind: string, cost: number, durationHours?: number, uses?: number, meta: Record<string, any> = {}) => {
    const { data, error } = await (supabase as any).rpc("purchase_entitlement", {
      _kind: kind, _cost: cost, _duration_hours: durationHours ?? null, _uses: uses ?? null, _metadata: meta,
    });
    if (error) {
      toast({ title: "Xatolik", description: error.message.includes("not enough") ? "Coin yetarli emas" : error.message, variant: "destructive" });
      return false;
    }
    await Promise.all([refetch(), refreshProfile()]);
    qc.invalidateQueries({ queryKey: ["entitlements"] });
    toast({ title: "Sotib olindi! 🎉", description: `Coin: ${data?.coins ?? "?"}` });
    return true;
  };

  const consume = async (kind: string) => {
    const { data, error } = await (supabase as any).rpc("consume_entitlement", { _kind: kind });
    if (error) return false;
    await refetch();
    return data?.ok === true;
  };

  return { entitlements, hasActive, usesLeft, purchase, consume, refetch };
};
