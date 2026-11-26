import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, Check } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const Notifications = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: notifs } = useQuery({
    queryKey: ["notifs", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("notifications").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(50);
      return data || [];
    },
    enabled: !!user,
  });

  const markRead = async (id: string) => {
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["notifs"] });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto">
        <header className="sticky top-0 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <Bell className="w-5 h-5 text-primary" />
          <h1 className="font-display font-black text-lg">Bildirishnomalar</h1>
        </header>
        <main className="px-4 py-6 space-y-2">
          {!notifs?.length && <p className="text-center text-sm text-muted-foreground font-semibold py-8">Hech narsa yo'q</p>}
          {notifs?.map((n) => (
            <div key={n.id} className={`p-3 rounded-2xl border-2 ${n.is_read ? "bg-card border-border" : "bg-primary/5 border-primary/30"}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <p className="font-display font-black text-sm">{n.title}</p>
                  <p className="text-xs font-semibold text-muted-foreground mt-0.5">{n.message}</p>
                </div>
                {!n.is_read && (
                  <button onClick={() => markRead(n.id)} className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Check className="w-4 h-4 text-primary" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </main>
      </div>
    </div>
  );
};

export default Notifications;
